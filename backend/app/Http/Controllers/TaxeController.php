<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Periodicite;
use App\Models\Taxe;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class TaxeController extends Controller
{
    private const CALCULATION_PARAMETERS = [
        'surface',
        'nombre_unites',
        'jour_stand',
        'nombre_jours',
        'nombre_nuitees',
        'quantite',
        'pourcentage',
        'tranche',
    ];

    private const TRANCHE_MEASURES = [
        'surface',
        'nombre_unites',
        'jour_stand',
        'nombre_jours',
        'nombre_nuitees',
        'quantite',
        'base_imposable',
    ];

    public function index(Request $request)
    {
        $query = Taxe::query()->with('periodicite');
        $query->with([
            'contribuableType:id,nom',
            'zoneReference:id,nom',
            'marcheReference:id,nom',
            'fokontanyReference:id,nom',
        ]);

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        return response()->json(
            ApiPagination::forRequest($query->orderBy('libelle')->orderBy('id'), $request)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['nullable', 'string', 'max:247'],
            'libelle' => ['required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'nature' => ['required', Rule::in(['taxe', 'redevance'])],
            'type_montant' => ['sometimes', Rule::in(['fixe', 'regle'])],
            'montant' => ['nullable', 'numeric', 'min:0'],
            'montant_fixe' => ['nullable', 'numeric', 'min:0'],
            'parametres_calcul' => ['nullable', 'array', 'min:1'],
            'parametres_calcul.*' => ['required', 'string', 'distinct', Rule::in(self::CALCULATION_PARAMETERS)],
            'base_calcul' => ['nullable', Rule::in([...self::CALCULATION_PARAMETERS, ...self::TRANCHE_MEASURES])],
            'tarif_unitaire' => ['nullable', 'numeric', 'min:0'],
            'tranches' => ['nullable', 'array', 'min:1'],
            'tranches.*.minimum' => ['required', 'numeric', 'min:0'],
            'tranches.*.maximum' => ['nullable', 'numeric', 'min:0'],
            'tranches.*.montant' => ['required', 'numeric', 'min:0'],
            'periodicite_id' => ['nullable', 'integer', 'exists:periodicites,id'],
            'n' => ['nullable', 'integer', 'min:1', 'max:3650'],
            'delai' => ['sometimes', 'integer', 'min:0', 'max:3650'],
            'delai_paiement_jours' => ['sometimes', 'integer', 'min:0', 'max:3650'],
            'partiel' => ['sometimes', 'boolean'],
            'date_debut' => ['nullable', 'date'],
            'date_fin' => ['nullable', 'date', 'after_or_equal:date_debut'],
            'penalite_type' => ['sometimes', Rule::in(['aucune', 'fixe', 'pourcentage'])],
            'penalite_valeur' => ['sometimes', 'numeric', 'min:0'],
            'contribuables_type_id' => ['nullable', 'integer', 'exists:contribuables_types,id'],
            'zone_id' => ['nullable', 'integer', 'exists:zones,id'],
            'marche_id' => ['nullable', 'integer', 'exists:marches,id'],
            'fokontany_id' => ['nullable', 'integer', 'exists:fokontany,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $validated['type_montant'] ??= 'fixe';
        if (array_key_exists('montant', $validated)) {
            $validated['montant_fixe'] = $validated['montant'];
            $validated['type_montant'] = 'fixe';
            unset($validated['montant']);
        }

        if ($validated['type_montant'] === 'fixe' && ! isset($validated['montant_fixe'])) {
            throw ValidationException::withMessages([
                'montant' => __('Le montant appliqué à chaque période est obligatoire.'),
            ]);
        }

        $periodicite = isset($validated['periodicite_id'])
            ? Periodicite::query()->findOrFail($validated['periodicite_id'])
            : null;
        if ($periodicite?->frequence === 'personnalisee' && empty($validated['n'])) {
            throw ValidationException::withMessages([
                'n' => __('Le nombre de jours est obligatoire pour une périodicité personnalisée.'),
            ]);
        }
        if ($periodicite?->frequence !== 'personnalisee') {
            $validated['n'] = null;
        }

        if (array_key_exists('delai', $validated)) {
            $validated['delai_paiement_jours'] = $validated['delai'];
            unset($validated['delai']);
        }
        $validated['delai_paiement_jours'] ??= 0;

        if ($validated['type_montant'] === 'regle') {
            $parameters = $validated['parametres_calcul']
                ?? (isset($validated['base_calcul']) ? [$validated['base_calcul']] : []);

            if ($parameters === []) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Sélectionnez au moins un paramètre de calcul.'),
                ]);
            }

            if (in_array('pourcentage', $parameters, true) && count($parameters) !== 1) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Le calcul en pourcentage ne peut pas être combiné avec d’autres paramètres.'),
                ]);
            }

            if (in_array('tranche', $parameters, true) && count($parameters) !== 1) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Le calcul par tranche ne peut pas être combiné avec d’autres paramètres.'),
                ]);
            }

            if ($parameters === ['tranche']) {
                if (! in_array($validated['base_calcul'] ?? null, self::TRANCHE_MEASURES, true)) {
                    throw ValidationException::withMessages([
                        'base_calcul' => __('Sélectionnez la mesure utilisée pour choisir une tranche.'),
                    ]);
                }

                $validated['tranches'] = $this->validatedTranches($validated['tranches'] ?? []);
                $validated['regle_calcul'] = 'tarif_par_tranche';
                $validated['tarif_unitaire'] = null;
                $validated['montant_fixe'] = null;
            } else {
                if (! empty($validated['tranches'])) {
                    throw ValidationException::withMessages([
                        'tranches' => __('Les tranches sont réservées au mode de calcul par tranche.'),
                    ]);
                }

                if (! isset($validated['tarif_unitaire'])) {
                    throw ValidationException::withMessages([
                        'tarif_unitaire' => __('Le tarif unitaire est obligatoire pour une règle de calcul.'),
                    ]);
                }

                if ($parameters === ['pourcentage'] && (float) $validated['tarif_unitaire'] > 100) {
                    throw ValidationException::withMessages([
                        'tarif_unitaire' => __('Le taux de pourcentage ne peut pas dépasser 100 %.'),
                    ]);
                }

                $validated['parametres_calcul'] = array_values($parameters);
                $validated['base_calcul'] = $parameters[0] === 'pourcentage'
                    ? null
                    : (count($parameters) === 1 ? $parameters[0] : null);
                $validated['regle_calcul'] = $parameters[0] === 'pourcentage'
                    ? 'prix_reference * tarif_unitaire / 100'
                    : implode(' * ', [...$parameters, 'tarif_unitaire']);
                $validated['montant_fixe'] = null;
                $validated['tranches'] = null;
            }
        } else {
            $validated['parametres_calcul'] = null;
            $validated['base_calcul'] = null;
            $validated['tarif_unitaire'] = null;
            $validated['regle_calcul'] = null;
            $validated['tranches'] = null;
        }

        foreach ([
            'contribuables_type_id' => 'categorie_contribuable',
            'zone_id' => 'zone',
            'marche_id' => 'marche',
            'fokontany_id' => 'secteur',
        ] as $referenceKey => $legacyKey) {
            if (array_key_exists($referenceKey, $validated)) {
                $validated[$legacyKey] = null;
            }
        }

        $code = $this->formatCode($validated['code'] ?? null);
        unset($validated['code']);

        if (Taxe::query()->where('code', $code)->exists()) {
            throw ValidationException::withMessages([
                'code' => __('Cette référence de taxe est déjà utilisée.'),
            ]);
        }

        $taxe = DB::transaction(function () use ($validated, $request, $code): Taxe {
            $taxe = Taxe::create($validated + [
                'code' => 'CTL-TAX-TMP-'.Str::uuid(),
                'partiel' => false,
                'is_active' => true,
            ]);

            $taxe->update(['code' => $code]);
            $this->audit($request, $taxe, 'taxe.created', [], $taxe->only([
                'code',
                'libelle',
                'nature',
                'type_montant',
                'montant_fixe',
                'regle_calcul',
                'base_calcul',
                'parametres_calcul',
                'tranches',
                'tarif_unitaire',
                'periodicite_id',
                'n',
                'delai_paiement_jours',
                'partiel',
                'contribuables_type_id',
                'zone_id',
                'marche_id',
                'fokontany_id',
                'is_active',
            ]));

            return $taxe;
        });

        return response()->json($taxe->load([
            'periodicite',
            'contribuableType:id,nom',
            'zoneReference:id,nom',
            'marcheReference:id,nom',
            'fokontanyReference:id,nom',
        ]), 201);
    }

    public function show(Taxe $taxe)
    {
        return response()->json($taxe->load([
            'periodicite',
            'contribuableType:id,nom',
            'zoneReference:id,nom',
            'marcheReference:id,nom',
            'fokontanyReference:id,nom',
        ]));
    }

    public function update(Request $request, Taxe $taxe)
    {
        $validated = $request->validate([
            'libelle' => ['sometimes', 'required', 'string', 'max:150'],
            'description' => ['nullable', 'string'],
            'nature' => ['sometimes', 'required', Rule::in(['taxe', 'redevance'])],
            'type_montant' => ['sometimes', 'required', Rule::in(['fixe', 'regle'])],
            'montant' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'montant_fixe' => ['nullable', 'required_if:type_montant,fixe', 'numeric', 'min:0'],
            'parametres_calcul' => ['sometimes', 'nullable', 'array', 'min:1'],
            'parametres_calcul.*' => ['required', 'string', 'distinct', Rule::in(self::CALCULATION_PARAMETERS)],
            'base_calcul' => ['sometimes', 'nullable', Rule::in([...self::CALCULATION_PARAMETERS, ...self::TRANCHE_MEASURES])],
            'tarif_unitaire' => ['nullable', 'numeric', 'min:0'],
            'tranches' => ['sometimes', 'nullable', 'array', 'min:1'],
            'tranches.*.minimum' => ['required', 'numeric', 'min:0'],
            'tranches.*.maximum' => ['nullable', 'numeric', 'min:0'],
            'tranches.*.montant' => ['required', 'numeric', 'min:0'],
            'periodicite_id' => ['sometimes', 'required', 'integer', 'exists:periodicites,id'],
            'n' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:3650'],
            'delai' => ['sometimes', 'required', 'integer', 'min:0', 'max:3650'],
            'delai_paiement_jours' => ['sometimes', 'integer', 'min:0', 'max:3650'],
            'partiel' => ['sometimes', 'boolean'],
            'date_debut' => ['sometimes', 'nullable', 'date'],
            'date_fin' => ['sometimes', 'nullable', 'date', 'after_or_equal:date_debut'],
            'penalite_type' => ['sometimes', Rule::in(['aucune', 'fixe', 'pourcentage'])],
            'penalite_valeur' => ['sometimes', 'numeric', 'min:0'],
            'contribuables_type_id' => ['sometimes', 'nullable', 'integer', 'exists:contribuables_types,id'],
            'zone_id' => ['sometimes', 'nullable', 'integer', 'exists:zones,id'],
            'marche_id' => ['sometimes', 'nullable', 'integer', 'exists:marches,id'],
            'fokontany_id' => ['sometimes', 'nullable', 'integer', 'exists:fokontany,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (array_key_exists('montant', $validated)) {
            $validated['montant_fixe'] = $validated['montant'];
            $validated['type_montant'] = 'fixe';
            unset($validated['montant']);
        }
        if (array_key_exists('delai', $validated)) {
            $validated['delai_paiement_jours'] = $validated['delai'];
            unset($validated['delai']);
        }

        $typeMontant = $validated['type_montant'] ?? $taxe->type_montant;
        $montantFixe = array_key_exists('montant_fixe', $validated)
            ? $validated['montant_fixe']
            : $taxe->montant_fixe;
        if ($typeMontant === 'fixe' && $montantFixe === null) {
            throw ValidationException::withMessages([
                'montant' => __('Le montant appliqué à chaque période est obligatoire.'),
            ]);
        }

        $periodiciteId = $validated['periodicite_id'] ?? $taxe->periodicite_id;
        $periodicite = $periodiciteId
            ? Periodicite::query()->findOrFail($periodiciteId)
            : null;
        $n = $validated['n'] ?? $taxe->n;
        if ($periodicite?->frequence === 'personnalisee' && empty($n)) {
            throw ValidationException::withMessages([
                'n' => __('Le nombre de jours est obligatoire pour une périodicité personnalisée.'),
            ]);
        }
        if ($periodicite?->frequence !== 'personnalisee' && array_key_exists('periodicite_id', $validated)) {
            $validated['n'] = null;
        }

        foreach ([
            'contribuables_type_id' => 'categorie_contribuable',
            'zone_id' => 'zone',
            'marche_id' => 'marche',
            'fokontany_id' => 'secteur',
        ] as $referenceKey => $legacyKey) {
            if (array_key_exists($referenceKey, $validated)) {
                $validated[$legacyKey] = null;
            }
        }

        if (($validated['type_montant'] ?? $taxe->type_montant) === 'regle') {
            $parameters = array_key_exists('parametres_calcul', $validated)
                ? ($validated['parametres_calcul'] ?? [])
                : (array_key_exists('base_calcul', $validated)
                    ? (isset($validated['base_calcul']) ? [$validated['base_calcul']] : [])
                    : ($taxe->parametres_calcul
                        ?? ($taxe->base_calcul ? [$taxe->base_calcul] : [])));
            $tarifUnitaire = $validated['tarif_unitaire'] ?? $taxe->tarif_unitaire;

            if ($parameters === []) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Sélectionnez au moins un paramètre de calcul.'),
                ]);
            }

            if (in_array('pourcentage', $parameters, true) && count($parameters) !== 1) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Le calcul en pourcentage ne peut pas être combiné avec d’autres paramètres.'),
                ]);
            }

            if (in_array('tranche', $parameters, true) && count($parameters) !== 1) {
                throw ValidationException::withMessages([
                    'parametres_calcul' => __('Le calcul par tranche ne peut pas être combiné avec d’autres paramètres.'),
                ]);
            }

            if ($parameters === ['tranche']) {
                $measure = $validated['base_calcul'] ?? $taxe->base_calcul;
                $tranches = array_key_exists('tranches', $validated)
                    ? ($validated['tranches'] ?? [])
                    : ($taxe->tranches ?? []);
                if (! in_array($measure, self::TRANCHE_MEASURES, true)) {
                    throw ValidationException::withMessages([
                        'base_calcul' => __('Sélectionnez la mesure utilisée pour choisir une tranche.'),
                    ]);
                }

                $validated['base_calcul'] = $measure;
                $validated['parametres_calcul'] = ['tranche'];
                $validated['tranches'] = $this->validatedTranches($tranches);
                $validated['regle_calcul'] = 'tarif_par_tranche';
                $validated['tarif_unitaire'] = null;
                $validated['montant_fixe'] = null;
            } else {
                if (array_key_exists('tranches', $validated) && ! empty($validated['tranches'])) {
                    throw ValidationException::withMessages([
                        'tranches' => __('Les tranches sont réservées au mode de calcul par tranche.'),
                    ]);
                }

                if ($tarifUnitaire === null) {
                    throw ValidationException::withMessages([
                        'tarif_unitaire' => __('Le tarif unitaire est obligatoire pour une règle de calcul.'),
                    ]);
                }

                if ($parameters === ['pourcentage'] && (float) $tarifUnitaire > 100) {
                    throw ValidationException::withMessages([
                        'tarif_unitaire' => __('Le taux de pourcentage ne peut pas dépasser 100 %.'),
                    ]);
                }

                $validated['parametres_calcul'] = array_values($parameters);
                $validated['base_calcul'] = $parameters[0] === 'pourcentage'
                    ? null
                    : (count($parameters) === 1 ? $parameters[0] : null);
                $validated['regle_calcul'] = $parameters[0] === 'pourcentage'
                    ? 'prix_reference * tarif_unitaire / 100'
                    : implode(' * ', [...$parameters, 'tarif_unitaire']);
                $validated['tarif_unitaire'] = $tarifUnitaire;
                $validated['montant_fixe'] = null;
                $validated['tranches'] = null;
            }
        } elseif (($validated['type_montant'] ?? $taxe->type_montant) === 'fixe') {
            $validated['parametres_calcul'] = null;
            $validated['base_calcul'] = null;
            $validated['tarif_unitaire'] = null;
            $validated['regle_calcul'] = null;
            $validated['tranches'] = null;
        }

        $before = $taxe->only(array_keys($validated));
        $taxe->update($validated);
        $this->audit($request, $taxe, 'taxe.updated', $before, $taxe->only(array_keys($validated)));

        return response()->json($taxe->fresh()->load([
            'periodicite',
            'contribuableType:id,nom',
            'zoneReference:id,nom',
            'marcheReference:id,nom',
            'fokontanyReference:id,nom',
        ]));
    }

    public function history(Taxe $taxe)
    {
        return response()->json(
            AuditLog::query()
                ->where('subject_type', Taxe::class)
                ->where('subject_id', $taxe->id)
                ->with('actor:id,nom,prenom')
                ->latest()
                ->simplePaginate(ApiPagination::PER_PAGE)
        );
    }

    public function activate(Request $request, Taxe $taxe)
    {
        $before = ['is_active' => $taxe->is_active];
        $taxe->update(['is_active' => true]);
        $this->audit($request, $taxe, 'taxe.activated', $before, ['is_active' => true]);

        return response()->json($taxe);
    }

    public function deactivate(Request $request, Taxe $taxe)
    {
        $before = ['is_active' => $taxe->is_active];
        $taxe->update(['is_active' => false]);
        $this->audit($request, $taxe, 'taxe.deactivated', $before, ['is_active' => false]);

        return response()->json($taxe);
    }

    public function destroy(Request $request, Taxe $taxe)
    {
        if ($taxe->affectations()->exists()) {
            throw ValidationException::withMessages([
                'taxe' => __('Retirez d’abord toutes les affectations de cette taxe avant de la supprimer.'),
            ]);
        }

        if ($taxe->obligations()->exists()) {
            throw ValidationException::withMessages([
                'taxe' => __('Cette taxe possède des obligations historiques et ne peut pas être supprimée.'),
            ]);
        }

        $this->audit($request, $taxe, 'taxe.deleted', $taxe->only([
            'code',
            'libelle',
            'nature',
            'montant_fixe',
            'periodicite_id',
            'n',
            'delai_paiement_jours',
            'partiel',
        ]), []);
        $taxe->delete();

        return response()->noContent();
    }

    private function audit(Request $request, Taxe $taxe, string $action, array $before, array $after): void
    {
        AuditLog::query()->create([
            'actor_id' => $request->user()->id,
            'action' => $action,
            'subject_type' => Taxe::class,
            'subject_id' => $taxe->id,
            'description' => 'Modification de la taxe '.$taxe->libelle.'.',
            'old_values' => $before,
            'new_values' => $after,
            'ip_address' => $request->ip(),
        ]);
    }

    private function nextCode(): string
    {
        $lastSequence = Taxe::query()
            ->where('code', 'like', 'CTL-TAX-%')
            ->pluck('code')
            ->reduce(function (int $lastSequence, string $code): int {
                if (preg_match('/^CTL-TAX-(\d+)$/', $code, $matches) === 1) {
                    return max($lastSequence, (int) $matches[1]);
                }

                return $lastSequence;
            }, 0);

        $sequence = $lastSequence + 1;
        do {
            $code = 'CTL-TAX-'.str_pad((string) $sequence++, 3, '0', STR_PAD_LEFT);
        } while (Taxe::query()->where('code', $code)->exists());

        return $code;
    }

    private function formatCode(?string $code): string
    {
        if (blank($code)) {
            return $this->nextCode();
        }

        $suffix = preg_replace('/^(?:(?:CTL|CLT)-)?TAX-/i', '', trim($code)) ?? trim($code);
        $suffix = strtoupper(Str::slug($suffix, '-'));

        return $suffix === '' ? $this->nextCode() : 'CTL-TAX-'.$suffix;
    }

    private function validatedTranches(array $tranches): array
    {
        if ($tranches === []) {
            throw ValidationException::withMessages([
                'tranches' => __('Ajoutez au moins une tranche de calcul.'),
            ]);
        }

        usort($tranches, fn (array $first, array $second): int => (float) $first['minimum'] <=> (float) $second['minimum']
        );

        foreach ($tranches as $index => $tranche) {
            $minimum = (float) $tranche['minimum'];
            $maximum = $tranche['maximum'] ?? null;

            if ($maximum !== null && (float) $maximum <= $minimum) {
                throw ValidationException::withMessages([
                    "tranches.{$index}.maximum" => __('La borne maximale doit être supérieure à la borne minimale.'),
                ]);
            }

            $next = $tranches[$index + 1] ?? null;
            if ($next && ($maximum === null || (float) $maximum > (float) $next['minimum'])) {
                throw ValidationException::withMessages([
                    "tranches.{$index}.maximum" => __('Les tranches ne peuvent pas se chevaucher.'),
                ]);
            }
        }

        return array_values($tranches);
    }
}
