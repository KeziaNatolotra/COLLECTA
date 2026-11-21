<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Taxe;
use App\Models\User;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AffectationController extends Controller
{
    public function index(Request $request)
    {
        $query = Affectation::query()->with([
            'taxe.periodicite',
            'periodicite',
            'contribuableType:id,nom',
            'zoneReference:id,nom',
            'marcheReference:id,nom',
            'fokontanyReference:id,nom',
            'contribuable.contribuable',
        ]);

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        if ($request->filled('taxe_id')) {
            $query->where('taxe_id', $request->integer('taxe_id'));
        }

        return response()->json(
            ApiPagination::forRequest($query->orderBy('id'), $request)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'taxe_id' => 'required|exists:taxes,id',
            'contribuable_id' => [
                'nullable',
                Rule::exists('users', 'id')->where('role', 'contribuables'),
            ],
            'periodicite_id' => ['nullable', 'integer', 'exists:periodicites,id'],
            'categorie_contribuable' => 'nullable|string|max:255',
            'contribuables_type_id' => 'nullable|exists:contribuables_types,id',
            'zone' => 'nullable|string|max:255',
            'zone_id' => 'nullable|exists:zones,id',
            'marche' => 'nullable|string|max:255',
            'marche_id' => 'nullable|exists:marches,id',
            'secteur' => 'nullable|string|max:255',
            'fokontany_id' => 'nullable|exists:fokontany,id',
            'date_debut' => 'required|date',
            'date_fin' => 'nullable|date|after_or_equal:date_debut',
            'delai_paiement_jours' => ['sometimes', 'integer', 'min:0', 'max:3650'],
            'prix_reference' => ['nullable', 'numeric', 'min:0.01', 'max:9999999999999.99'],
            'base_imposable' => ['nullable', 'numeric', 'min:0.01', 'max:9999999999999.99'],
            'surface' => ['nullable', 'numeric', 'min:0', 'max:999999999'],
            'nombre_unites' => ['nullable', 'integer', 'min:0', 'max:999999999'],
            'quantite' => ['nullable', 'numeric', 'min:0', 'max:9999999999999.99'],
            'nombre_jours' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'nombre_nuitees' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'observations' => 'nullable|string|max:2000',
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $taxe = Taxe::query()->with('periodicite')->findOrFail($validated['taxe_id']);
        $validated['periodicite_id'] ??= $taxe->periodicite_id;
        $validated['delai_paiement_jours'] ??= $taxe->delai_paiement_jours ?? 0;
        if (! $validated['periodicite_id']) {
            throw ValidationException::withMessages([
                'taxe_id' => __('La taxe sélectionnée doit définir une périodicité.'),
            ]);
        }
        $calculationParameters = $taxe->type_montant === 'regle'
            ? ($taxe->parametres_calcul ?? ($taxe->base_calcul ? [$taxe->base_calcul] : []))
            : [];
        $hasSpecificContributor = ! empty($validated['contribuable_id']);
        $isPercentageTax = in_array('pourcentage', $calculationParameters, true);
        $isBracketTax = in_array('tranche', $calculationParameters, true);
        $requiredParameters = $isPercentageTax
            ? ['base_imposable']
            : ($isBracketTax ? [$taxe->base_calcul] : $calculationParameters);
        $requiredParameters = array_map(
            fn (?string $parameter): ?string => $parameter === 'jour_stand'
                ? 'nombre_jours'
                : $parameter,
            $requiredParameters
        );
        $profile = $hasSpecificContributor
            ? User::query()->with('contribuable')->findOrFail($validated['contribuable_id'])->contribuable
            : null;

        foreach ([
            'surface',
            'nombre_unites',
            'quantite',
            'nombre_jours',
            'nombre_nuitees',
            'base_imposable',
        ] as $parameter) {
            $field = $parameter;
            if ($isPercentageTax && $parameter === 'base_imposable') {
                $field = 'prix_reference';
            }
            $isConfigured = in_array($parameter, $requiredParameters, true);
            $hasValue = isset($validated[$field])
                || ($field === 'base_imposable' && isset($validated['prix_reference']))
                || ($field === 'prix_reference' && isset($validated['base_imposable']));

            if ($isConfigured && ! $hasValue) {
                $profileValue = match ($parameter) {
                    'surface' => $profile?->surface,
                    'nombre_unites' => $profile?->nombre_unites,
                    default => null,
                };
                $isProfileParameter = in_array($parameter, ['surface', 'nombre_unites'], true);

                if (! $isProfileParameter || ($hasSpecificContributor && $profileValue === null)) {
                    throw ValidationException::withMessages([
                        $field => __('Cette donnée est obligatoire pour la règle de calcul sélectionnée.'),
                    ]);
                }
            }

            if ($hasValue && ! $isConfigured) {
                throw ValidationException::withMessages([
                    $field => __('Cette donnée n’est pas utilisée par la règle de calcul sélectionnée.'),
                ]);
            }
        }

        if (array_key_exists('base_imposable', $validated)) {
            if (array_key_exists('prix_reference', $validated)) {
                throw ValidationException::withMessages([
                    'base_imposable' => __('Renseignez la base imposable une seule fois.'),
                ]);
            }

            $validated['prix_reference'] = $validated['base_imposable'];
            unset($validated['base_imposable']);
        }

        if ($isPercentageTax && ! isset($validated['prix_reference'])) {
            throw ValidationException::withMessages([
                'prix_reference' => __('La base imposable est obligatoire pour une taxe en pourcentage.'),
            ]);
        }

        if (
            ! $isPercentageTax
            && ! ($isBracketTax && $taxe->base_calcul === 'base_imposable')
            && array_key_exists('prix_reference', $validated)
        ) {
            throw ValidationException::withMessages([
                'prix_reference' => __('La base imposable n’est pas utilisée par cette règle de calcul.'),
            ]);
        }

        $affectation = Affectation::create($validated + [
            'delai_paiement_jours' => 0,
            'is_active' => true,
        ]);

        return response()->json(
            $affectation->load([
                'taxe.periodicite',
                'periodicite',
                'contribuableType:id,nom',
                'zoneReference:id,nom',
                'marcheReference:id,nom',
                'fokontanyReference:id,nom',
                'contribuable.contribuable',
            ]),
            201
        );
    }

    public function show(Affectation $affectation)
    {
        return response()->json(
            $affectation->load([
                'taxe.periodicite',
                'periodicite',
                'contribuableType:id,nom',
                'zoneReference:id,nom',
                'marcheReference:id,nom',
                'fokontanyReference:id,nom',
                'contribuable.contribuable',
            ])
        );
    }

    public function deactivate(Affectation $affectation)
    {
        $affectation->update(['is_active' => false]);

        return response()->json($affectation);
    }

    public function destroy(Affectation $affectation)
    {
        $affectation->delete();

        return response()->noContent();
    }
}
