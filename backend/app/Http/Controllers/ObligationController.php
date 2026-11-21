<?php

namespace App\Http\Controllers;

use App\Models\Affectation;
use App\Models\Contribuable;
use App\Models\Obligation;
use App\Models\Periodicite;
use App\Models\Taxe;
use App\Models\User;
use App\Notifications\ObligationGeneratedNotification;
use App\Support\ApiPagination;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ObligationController extends Controller
{
    public function index(Request $request)
    {
        $query = Obligation::query()->with([
            'contribuable.contribuable',
            'taxe.periodicite',
            'affectation',
        ])->withSum([
            'paiements as paiements_en_attente' => fn (Builder $payments) => $payments
                ->where('statut', 'pending'),
        ], 'montant');

        if ($request->user()->role === 'contribuables') {
            $query->where('contribuable_id', $request->user()->id);
        } elseif ($request->filled('contribuable_id')) {
            $query->where('contribuable_id', $request->integer('contribuable_id'));
        }

        if ($request->filled('taxe_id')) {
            $query->where('taxe_id', $request->integer('taxe_id'));
        }

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut')->toString());
        }

        return response()->json(ApiPagination::forRequest(
            $query->orderByDesc('date_echeance')->orderByDesc('id'),
            $request
        ));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'contribuable_id' => [
                'required',
                Rule::exists('users', 'id')->where('role', 'contribuables'),
            ],
            'affectation_id' => ['required', 'exists:affectations,id'],
            'date_echeance' => ['required', 'date'],
            'observations' => ['nullable', 'string', 'max:2000'],
            'quantites' => ['nullable', 'array'],
            'quantites.surface' => ['sometimes', 'numeric', 'min:0', 'max:999999999'],
            'quantites.nombre_unites' => ['sometimes', 'integer', 'min:0', 'max:999999999'],
            'quantites.jour_stand' => ['sometimes', 'integer', 'min:1', 'max:3650'],
            'quantites.nombre_jours' => ['sometimes', 'integer', 'min:1', 'max:3650'],
            'quantites.nombre_nuitees' => ['sometimes', 'integer', 'min:1', 'max:3650'],
            'quantites.quantite' => ['sometimes', 'numeric', 'min:0', 'max:9999999999999.99'],
            'quantites.base_imposable' => ['sometimes', 'numeric', 'min:0.01', 'max:9999999999999.99'],
        ]);

        $contribuable = User::query()
            ->with([
                'contribuable.contribuableType',
                'contribuable.zone',
                'contribuable.marche',
                'contribuable.fokontany',
            ])
            ->findOrFail($validated['contribuable_id']);
        if (
            ! $contribuable->is_active
            || (
                $contribuable->contribuable?->statut !== null
                && $contribuable->contribuable->statut !== 'actif'
            )
        ) {
            throw ValidationException::withMessages([
                'contribuable_id' => __('Le contribuable sélectionné est inactif.'),
            ]);
        }

        $affectation = Affectation::query()
            ->with(['taxe.periodicite', 'periodicite'])
            ->whereKey($validated['affectation_id'])
            ->where('is_active', true)
            ->first();

        if (
            ! $affectation
            || ! $affectation->taxe
            || ! $affectation->taxe->is_active
            || ! $contribuable->contribuable
            || (
                $affectation->contribuable_id
                && $affectation->contribuable_id !== $contribuable->id
            )
            || ! $this->matchesTarget($affectation->taxe, $contribuable->contribuable, $affectation)
        ) {
            throw ValidationException::withMessages([
                'affectation_id' => __('L’affectation ne correspond pas à la taxe et au contribuable sélectionnés.'),
            ]);
        }

        $taxe = $affectation->taxe;
        $periodicite = $taxe->periodicite ?? $affectation->periodicite;
        $dateDebut = $affectation->date_debut ?? $taxe->date_debut;
        $dateFin = $affectation->date_fin ?? $taxe->date_fin;
        $dateReference = $this->businessToday();

        if (
            ! $periodicite
            || ! $periodicite->is_active
            || ! $dateDebut
            || ! $this->isWithinApplicationDates($dateDebut, $dateFin, $dateReference)
        ) {
            throw ValidationException::withMessages([
                'affectation_id' => __('L’affectation n’a pas de période active valide aujourd’hui.'),
            ]);
        }

        $period = $this->periodFor($periodicite, $dateDebut, $dateFin, $dateReference, $taxe->n);

        if ($period === null) {
            throw ValidationException::withMessages([
                'affectation_id' => __('Aucune période de facturation active ne correspond à cette affectation aujourd’hui.'),
            ]);
        }

        $periodAttributes = [
            'contribuable_id' => $contribuable->id,
            'taxe_id' => $taxe->id,
            'periode_debut' => $period['start']->toDateString(),
            'periode_fin' => $period['end']->toDateString(),
        ];

        if ($this->findExistingForPeriod($periodAttributes)) {
            return $this->duplicatePeriodResponse();
        }

        $calculation = $this->calculateAmount(
            $taxe,
            $contribuable->contribuable,
            $affectation,
            $validated['quantites'] ?? []
        );

        if ($calculation === null) {
            $missing = $this->missingCalculationParameters(
                $taxe,
                $contribuable->contribuable,
                $affectation,
                $validated['quantites'] ?? []
            );
            throw ValidationException::withMessages([
                'quantites' => __('Renseignez les paramètres manquants : ').implode(', ', $missing).'.',
            ]);
        }

        try {
            $obligation = Obligation::create([
                ...$periodAttributes,
                'affectation_id' => $affectation->id,
                'date_echeance' => $validated['date_echeance'],
                'observations' => $validated['observations'] ?? null,
                'montant_du' => $calculation['amount'],
                'configuration_calcul' => $calculation['snapshot'],
                'montant_paye' => 0,
                'statut' => $this->dateInBusinessTimezone($validated['date_echeance'])->lt($dateReference)
                    ? 'en_retard'
                    : 'a_payer',
            ]);
        } catch (UniqueConstraintViolationException $exception) {
            if (! $this->findExistingForPeriod($periodAttributes)) {
                throw $exception;
            }

            return $this->duplicatePeriodResponse();
        }

        return response()->json(
            $obligation->load(['contribuable.contribuable', 'taxe.periodicite']),
            201
        );
    }

    public function generate(Request $request)
    {
        $validated = $request->validate([
            'taxe_id' => ['nullable', 'integer', 'exists:taxes,id'],
            'date_reference' => ['nullable', 'date'],
        ]);

        $reference = $this->dateInBusinessTimezone($validated['date_reference'] ?? null)
            ?? $this->businessToday();
        $taxes = Taxe::query()
            ->with('periodicite')
            ->where('is_active', true)
            ->when(
                isset($validated['taxe_id']),
                fn (Builder $query) => $query->whereKey($validated['taxe_id'])
            )
            ->get();

        $created = [];
        $skipped = [];

        foreach ($taxes as $taxe) {
            $affectations = Affectation::query()
                ->with('periodicite')
                ->where('taxe_id', $taxe->id)
                ->where('is_active', true)
                ->get();
            if ($affectations->isEmpty()) {
                continue;
            }

            $users = User::query()
                ->where('role', 'contribuables')
                ->where('is_active', true)
                ->whereHas('contribuable')
                ->with(
                    'contribuable.contribuableType',
                    'contribuable.zone',
                    'contribuable.marche',
                    'contribuable.fokontany',
                    'notificationSettings'
                )
                ->orderBy('id')
                ->get();

            foreach ($affectations as $affectation) {
                $periodicite = $taxe->periodicite ?? $affectation?->periodicite;

                if (! $periodicite || ! $periodicite->is_active) {
                    continue;
                }

                $dateDebut = $affectation?->date_debut ?? $taxe->date_debut;
                $dateFin = $affectation?->date_fin ?? $taxe->date_fin;

                if (! $dateDebut || ! $this->isWithinApplicationDates($dateDebut, $dateFin, $reference)) {
                    continue;
                }

                $period = $this->periodFor(
                    $periodicite,
                    $dateDebut,
                    $dateFin,
                    $reference,
                    $taxe->n
                );

                if ($period === null) {
                    continue;
                }

                if (
                    $affectation
                    && ! $this->isWithinApplicationDates(
                        $dateDebut,
                        $dateFin,
                        $period['start']
                    )
                ) {
                    continue;
                }

                foreach ($users as $user) {
                    $profile = $user->contribuable;

                    if (! $profile || ($profile->statut !== null && $profile->statut !== 'actif')) {
                        continue;
                    }

                    if (
                        $affectation?->contribuable_id
                        && $affectation->contribuable_id !== $user->id
                    ) {
                        continue;
                    }

                    if (! $this->matchesTarget($taxe, $profile, $affectation)) {
                        continue;
                    }

                    $attributes = [
                        'taxe_id' => $taxe->id,
                        'contribuable_id' => $user->id,
                        'periode_debut' => $period['start']->toDateString(),
                        'periode_fin' => $period['end']->toDateString(),
                    ];

                    $existing = $this->findExistingForPeriod($attributes);

                    if ($existing) {
                        continue;
                    }

                    $calculation = $this->calculateAmount($taxe, $profile, $affectation);

                    if ($calculation === null) {
                        $missing = $this->missingCalculationParameters(
                            $taxe,
                            $profile,
                            $affectation
                        );
                        $skipped[] = [
                            'taxe_id' => $taxe->id,
                            'contribuable_id' => $user->id,
                            'base_calcul' => $taxe->base_calcul,
                            'parametres_manquants' => $missing,
                            'message' => __('Complétez les paramètres manquants de l’affectation avant de générer cette obligation.'),
                        ];

                        continue;
                    }

                    $deadline = $period['end']
                        ->copy()
                        ->addDays(
                            (int) $taxe->delai_paiement_jours
                        );

                    try {
                        $obligation = Obligation::query()->create([
                            ...$attributes,
                            'affectation_id' => $affectation?->id,
                            'date_echeance' => $deadline->toDateString(),
                            'montant_du' => $calculation['amount'],
                            'configuration_calcul' => $calculation['snapshot'],
                            'montant_paye' => 0,
                            'statut' => $deadline->isPast() ? 'en_retard' : 'a_payer',
                        ]);
                        $created[] = $obligation;

                        $notificationType = $deadline->isPast() ? 'overdue' : 'upcoming_due';

                        if ($user->notificationSettings?->preferences[$notificationType] ?? true) {
                            $user->notify(new ObligationGeneratedNotification(
                                $obligation->load('taxe'),
                                $notificationType
                            ));
                        }
                    } catch (UniqueConstraintViolationException $exception) {
                        $existing = $this->findExistingForPeriod($attributes);

                        if (! $existing) {
                            throw $exception;
                        }
                    }
                }
            }
        }

        return response()->json([
            'message' => __('Génération des obligations terminée.'),
            'created_count' => count($created),
            'obligations' => $created,
            'skipped_count' => count($skipped),
            'skipped' => $skipped,
        ]);
    }

    public function show(Obligation $obligation)
    {
        abort_unless(
            auth()->user()->role !== 'contribuables'
                || $obligation->contribuable_id === auth()->id(),
            404
        );

        return response()->json(
            $obligation->load([
                'contribuable.contribuable',
                'taxe.periodicite',
                'affectation',
            ])
        );
    }

    public function cancel(Request $request, Obligation $obligation)
    {
        if ($obligation->statut === 'annulee') {
            return response()->json($obligation);
        }

        $validated = $request->validate([
            'motif_annulation' => ['required', 'string', 'max:500'],
        ]);

        $obligation->update([
            'statut' => 'annulee',
            'motif_annulation' => $validated['motif_annulation'],
        ]);

        return response()->json($obligation);
    }

    private function findExistingForPeriod(array $attributes): ?Obligation
    {
        return Obligation::query()
            ->where('taxe_id', $attributes['taxe_id'])
            ->where('contribuable_id', $attributes['contribuable_id'])
            ->whereDate('periode_debut', $attributes['periode_debut'])
            ->whereDate('periode_fin', $attributes['periode_fin'])
            ->first();
    }

    private function duplicatePeriodResponse(): JsonResponse
    {
        return response()->json([
            'message' => __('Une obligation existe déjà pour ce contribuable, cette taxe et cette période.'),
        ], 409);
    }

    private function businessToday(): Carbon
    {
        return Carbon::now(config('app.business_timezone'))->startOfDay();
    }

    private function dateInBusinessTimezone(mixed $value): ?Carbon
    {
        if ($value === null || $value === '') {
            return null;
        }

        $date = Carbon::parse($value)->toDateString();

        return Carbon::parse($date, config('app.business_timezone'))->startOfDay();
    }

    private function calculateAmount(
        Taxe $taxe,
        ?Contribuable $contribuable,
        ?Affectation $affectation = null,
        array $providedQuantities = []
    ): ?array {
        if ($taxe->type_montant === 'fixe') {
            if ($taxe->montant_fixe === null) {
                throw ValidationException::withMessages([
                    'taxe_id' => __('La taxe doit définir un montant fixe pour générer les obligations.'),
                ]);
            }

            $amount = (string) $taxe->montant_fixe;

            return [
                'amount' => $amount,
                'snapshot' => [
                    'type_montant' => 'fixe',
                    'montant_fixe' => $amount,
                    'montant_calcule' => $amount,
                ],
            ];
        }

        $configuredParameters = $taxe->parametres_calcul
            ?? ($taxe->base_calcul ? [$taxe->base_calcul] : []);

        if (in_array('pourcentage', $configuredParameters, true)) {
            if (count($configuredParameters) !== 1 || $taxe->tarif_unitaire === null) {
                throw ValidationException::withMessages([
                    'taxe_id' => __('La taxe en pourcentage doit définir uniquement un taux de calcul.'),
                ]);
            }

            $baseImposable = $affectation?->prix_reference
                ?? ($providedQuantities['base_imposable'] ?? null)
                ?? ($providedQuantities['prix_reference'] ?? null);
            if ($baseImposable === null) {
                return null;
            }

            $rate = (float) $taxe->tarif_unitaire;
            $referencePrice = (float) $baseImposable;
            $amount = number_format(
                round($referencePrice * $rate / 100, 2, PHP_ROUND_HALF_UP),
                2,
                '.',
                ''
            );

            return [
                'amount' => $amount,
                'snapshot' => [
                    'type_montant' => 'regle',
                    'parametres_calcul' => ['pourcentage'],
                    'taux_pourcentage' => (string) $taxe->tarif_unitaire,
                    'base_imposable' => (string) $baseImposable,
                    'prix_reference' => (string) $baseImposable,
                    'formule' => 'prix_reference * taux_pourcentage / 100',
                    'montant_calcule' => $amount,
                ],
            ];
        }

        if (in_array('tranche', $configuredParameters, true)) {
            $measure = $taxe->base_calcul;
            $quantity = $measure
                ? $this->quantityFor($measure, $contribuable, $affectation, $providedQuantities)
                : null;

            if ($quantity === null) {
                return null;
            }

            foreach ($taxe->tranches ?? [] as $tranche) {
                $minimum = (float) $tranche['minimum'];
                $maximum = $tranche['maximum'] ?? null;

                if (
                    (float) $quantity >= $minimum
                    && ($maximum === null || (float) $quantity < (float) $maximum)
                ) {
                    $amount = number_format(
                        round((float) $tranche['montant'], 2, PHP_ROUND_HALF_UP),
                        2,
                        '.',
                        ''
                    );

                    return [
                        'amount' => $amount,
                        'snapshot' => [
                            'type_montant' => 'regle',
                            'parametres_calcul' => ['tranche'],
                            'mesure' => $measure,
                            'valeur_mesuree' => $quantity,
                            'tranche_appliquee' => [
                                'minimum' => (string) $tranche['minimum'],
                                'maximum' => $maximum === null ? null : (string) $maximum,
                                'montant' => $amount,
                            ],
                            'montant_calcule' => $amount,
                        ],
                    ];
                }
            }

            throw ValidationException::withMessages([
                'tranches' => __('Aucune tranche ne correspond à la valeur renseignée.'),
            ]);
        }

        $parameters = $this->calculationParameters($taxe);
        if ($taxe->type_montant !== 'regle' || $parameters === [] || $taxe->tarif_unitaire === null) {
            throw ValidationException::withMessages([
                'taxe_id' => __('La taxe doit définir ses paramètres de calcul et son tarif unitaire.'),
            ]);
        }

        $quantities = [];
        $amount = (float) $taxe->tarif_unitaire;

        foreach ($parameters as $parameter) {
            $quantity = $this->quantityFor(
                $parameter,
                $contribuable,
                $affectation,
                $providedQuantities
            );

            if ($quantity === null) {
                return null;
            }

            $quantities[$parameter] = $quantity;
            $amount *= (float) $quantity;
        }

        $amount = number_format(round($amount, 2, PHP_ROUND_HALF_UP), 2, '.', '');

        return [
            'amount' => $amount,
            'snapshot' => [
                'type_montant' => 'regle',
                'parametres_calcul' => $parameters,
                'tarif_unitaire' => (string) $taxe->tarif_unitaire,
                'quantites' => $quantities,
                'formule' => implode(' * ', [...$parameters, 'tarif_unitaire']),
                'montant_calcule' => $amount,
            ],
        ];
    }

    private function calculationParameters(Taxe $taxe): array
    {
        $parameters = $taxe->parametres_calcul
            ?? ($taxe->base_calcul ? [$taxe->base_calcul] : []);
        $allowed = [
            'surface',
            'nombre_unites',
            'jour_stand',
            'nombre_jours',
            'nombre_nuitees',
            'quantite',
        ];

        return array_values(array_unique(array_filter(
            $parameters,
            fn (mixed $parameter): bool => is_string($parameter)
                && in_array($parameter, $allowed, true)
        )));
    }

    private function quantityFor(
        string $parameter,
        ?Contribuable $contribuable,
        ?Affectation $affectation,
        array $providedQuantities
    ): int|float|string|null {
        if (array_key_exists($parameter, $providedQuantities)) {
            return $providedQuantities[$parameter];
        }

        return match ($parameter) {
            'surface' => $contribuable?->surface ?? $affectation?->surface,
            'nombre_unites' => $contribuable?->nombre_unites ?? $affectation?->nombre_unites,
            'quantite' => $affectation?->quantite,
            'jour_stand', 'nombre_jours' => $affectation?->nombre_jours,
            'nombre_nuitees' => $affectation?->nombre_nuitees,
            'base_imposable' => $affectation?->prix_reference,
            default => null,
        };
    }

    private function missingCalculationParameters(
        Taxe $taxe,
        ?Contribuable $contribuable,
        ?Affectation $affectation,
        array $providedQuantities = []
    ): array {
        $configuredParameters = $taxe->parametres_calcul
            ?? ($taxe->base_calcul ? [$taxe->base_calcul] : []);

        if (in_array('pourcentage', $configuredParameters, true)) {
            $hasBase = $affectation?->prix_reference !== null
                || isset($providedQuantities['base_imposable'])
                || isset($providedQuantities['prix_reference']);

            return $hasBase ? [] : ['prix_reference'];
        }

        if (in_array('tranche', $configuredParameters, true)) {
            return $taxe->base_calcul === null
                || $this->quantityFor($taxe->base_calcul, $contribuable, $affectation, $providedQuantities) === null
                ? [$taxe->base_calcul ?? 'mesure']
                : [];
        }

        return array_values(array_filter(
            $this->calculationParameters($taxe),
            fn (string $parameter): bool => $this->quantityFor(
                $parameter,
                $contribuable,
                $affectation,
                $providedQuantities
            ) === null
        ));
    }

    private function isWithinApplicationDates(
        mixed $dateDebut,
        mixed $dateFin,
        Carbon $date
    ): bool {
        $start = $this->dateInBusinessTimezone($dateDebut);
        $end = $this->dateInBusinessTimezone($dateFin);

        return (! $start || $date->greaterThanOrEqualTo($start))
            && (! $end || $date->lessThanOrEqualTo($end));
    }

    private function periodFor(
        Periodicite $periodicite,
        mixed $dateDebut,
        mixed $dateFin,
        Carbon $date,
        ?int $customInterval = null
    ): ?array {
        $periodicityStart = $this->dateInBusinessTimezone($periodicite->date_debut);
        $periodicityEnd = $this->dateInBusinessTimezone($periodicite->date_fin);

        if ($periodicityStart && $date->lt($periodicityStart)) {
            return null;
        }

        if ($periodicityEnd && $date->gt($periodicityEnd)) {
            return null;
        }

        $start = $date->copy();
        $end = $date->copy();
        $applicationStart = $this->dateInBusinessTimezone($dateDebut);
        if (! $applicationStart) {
            return null;
        }

        $applicationEnd = $this->dateInBusinessTimezone($dateFin) ?? $applicationStart;

        switch ($periodicite->frequence) {
            case 'journaliere':
                break;
            case 'hebdomadaire':
                $start->startOfWeek();
                $end->endOfWeek();
                break;
            case 'mensuelle':
                $start->startOfMonth();
                $end->endOfMonth();
                break;
            case 'trimestrielle':
                $start->startOfQuarter();
                $end->endOfQuarter();
                break;
            case 'semestrielle':
                $start->month($date->month <= 6 ? 1 : 7)->startOfMonth();
                $end = $start->copy()->addMonths(5)->endOfMonth();
                break;
            case 'annuelle':
                $start->startOfYear();
                $end->endOfYear();
                break;
            case 'ponctuelle':
                $start = $applicationStart->copy();
                $end = $applicationEnd->copy();
                break;
            case 'personnalisee':
                $rules = json_decode((string) $periodicite->regles_echeance, true);
                $interval = $customInterval
                    ?? (is_array($rules) ? (int) ($rules['intervalle_jours'] ?? 0) : 0);

                if ($interval < 1) {
                    throw ValidationException::withMessages([
                        'periodicite_id' => __('La périodicité personnalisée doit définir intervalle_jours supérieur à zéro.'),
                    ]);
                }

                $base = $applicationStart->copy();

                if ($date->lt($base)) {
                    return null;
                }

                $elapsed = (int) $base->diffInDays($date);
                $start = $base->addDays(intdiv($elapsed, $interval) * $interval);
                $end = $start->copy()->addDays($interval - 1);
                break;
            default:
                return null;
        }

        if ($start->gt($date) || $end->lt($date)) {
            return null;
        }

        if ($dateFin && $start->gt(Carbon::parse($dateFin))) {
            return null;
        }

        return [
            'start' => $start->startOfDay(),
            'end' => $end->endOfDay(),
        ];
    }

    private function matchesTarget(Taxe $taxe, $profile, ?Affectation $affectation): bool
    {
        $targets = [
            [
                'affectation_field' => 'categorie_contribuable',
                'affectation_id_field' => 'contribuables_type_id',
                'profile_id_field' => 'contribuables_type_id',
                'profile_name' => $profile->contribuableType?->nom,
            ],
            [
                'affectation_field' => 'zone',
                'affectation_id_field' => 'zone_id',
                'profile_id_field' => 'zone_id',
                'profile_name' => $profile->zone?->nom,
            ],
            [
                'affectation_field' => 'marche',
                'affectation_id_field' => 'marche_id',
                'profile_id_field' => 'marche_id',
                'profile_name' => $profile->marche?->nom,
            ],
            [
                'affectation_field' => 'secteur',
                'affectation_id_field' => 'fokontany_id',
                'profile_id_field' => 'fokontany_id',
                'profile_name' => $profile->fokontany?->nom,
            ],
        ];

        foreach ($targets as $target) {
            $assignmentId = $affectation
                ? $affectation->{$target['affectation_id_field']}
                : $taxe->{$target['affectation_id_field']};

            if ($assignmentId !== null) {
                if ((int) $assignmentId !== (int) $profile->{$target['profile_id_field']}) {
                    return false;
                }

                continue;
            }

            $assignmentValue = $affectation
                ? $affectation->{$target['affectation_field']}
                : $taxe->{$target['affectation_field']};

            if ($assignmentValue !== null && $assignmentValue !== '') {
                if (mb_strtolower($assignmentValue) !== mb_strtolower((string) $target['profile_name'])) {
                    return false;
                }

                continue;
            }
        }

        return true;
    }
}
