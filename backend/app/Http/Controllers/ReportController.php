<?php

namespace App\Http\Controllers;

use App\Models\Agent;
use App\Models\AuditLog;
use App\Models\Controle;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\Taxe;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    private const REPORTS = [
        'revenues' => 'État des recettes',
        'taxpayers' => 'Contribuables',
        'obligations' => 'Obligations fiscales (hors paiements)',
        'payments' => 'Paiements et transactions Mobile Money',
        'late-taxpayers' => 'Obligations en retard',
        'taxes' => 'Taxes et redevances',
        'controls' => 'Contrôles terrain',
        'agents' => 'Activité des agents',
        'zones' => 'Situation par zone',
        'audit' => 'Journal d’audit',
    ];

    public function index()
    {
        $reports = collect(self::REPORTS)
            ->map(fn (string $label, string $key) => [
                'id' => $key,
                'libelle' => $label,
            ])
            ->values();

        return response()->json(['reports' => $reports]);
    }

    public function show(Request $request, string $report)
    {
        return response()->json([
            'report' => $report,
            'data' => $this->data($report, $request),
        ]);
    }

    public function export(Request $request, string $report): StreamedResponse
    {
        $rows = $this->data($report, $request);

        abort_if($rows->isEmpty(), 404, __('Aucune donnée à exporter.'));

        return response()->streamDownload(function () use ($rows): void {
            $stream = fopen('php://output', 'wb');

            if ($stream === false) {
                throw new \RuntimeException('Impossible de générer le fichier CSV.');
            }

            fwrite($stream, "\xEF\xBB\xBF");
            $first = $rows->first();
            fputcsv($stream, array_keys($first), ';');

            foreach ($rows as $row) {
                fputcsv(
                    $stream,
                    array_map(fn ($value) => $this->csvSafe($value), array_values($row)),
                    ';'
                );
            }

            fclose($stream);
        }, "collecta-{$report}.csv", [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    private function data(string $report, Request $request): Collection
    {
        abort_unless(array_key_exists($report, self::REPORTS), 404);

        $filters = $request->validate([
            'period' => ['sometimes', 'in:day,month,year'],
            'date' => ['required_with:period', 'date_format:Y-m-d'],
        ]);
        $periodRange = null;
        if (isset($filters['period'])) {
            $date = CarbonImmutable::createFromFormat('!Y-m-d', $filters['date']);
            $periodRange = match ($filters['period']) {
                'day' => [$date->startOfDay(), $date->endOfDay()],
                'month' => [$date->startOfMonth()->startOfDay(), $date->endOfMonth()->endOfDay()],
                'year' => [$date->startOfYear()->startOfDay(), $date->endOfYear()->endOfDay()],
            };
        }

        $periodMonth = $request->integer('month');
        $periodMonth = $periodMonth >= 1 && $periodMonth <= 12 ? $periodMonth : null;
        $periodYear = $request->integer('year');
        $periodYear = $periodYear >= 2000 && $periodYear <= 2100 ? $periodYear : null;

        $agentZoneIds = null;
        if ($request->user()->role === 'agent_collecteur') {
            $agent = $request->user()->agent;
            abort_unless($agent !== null, 403);
            $agentZoneIds = $agent->zonesAssignees()->pluck('zones.id');
        }

        return match ($report) {
            'revenues' => $this->taxReportRows($request, $periodRange, $agentZoneIds, false),
            'taxpayers' => User::query()
                ->where('role', 'contribuables')
                ->with('contribuable.contribuableType', 'contribuable.zone', 'contribuable.marche')
                ->when($periodRange !== null, fn ($query) => $query->whereBetween('created_at', $periodRange))
                ->when($agentZoneIds !== null, fn ($query) => $query->whereHas(
                    'contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                ))
                ->orderBy('nom')
                ->get()
                ->map(fn (User $user) => [
                    'reference' => $user->contribuable?->reference,
                    'nom' => trim($user->nom.' '.$user->prenom),
                    'categorie' => $user->contribuable?->contribuableType?->nom,
                    'zone' => $user->contribuable?->zone?->nom,
                    'marche' => $user->contribuable?->marche?->nom,
                    'statut' => $user->contribuable?->statut,
                    'created_at' => $user->created_at?->toDateTimeString(),
                ]),
            'obligations' => Obligation::query()
                ->with(['taxe:id,libelle', 'contribuable:id,nom,prenom'])
                ->when(
                    $periodRange !== null,
                    fn ($query) => $query
                        ->whereDate('periode_debut', '>=', $periodRange[0]->toDateString())
                        ->whereDate('periode_debut', '<=', $periodRange[1]->toDateString())
                )
                ->when(
                    $periodMonth !== null,
                    fn ($query) => $query
                        ->whereMonth('periode_debut', $periodMonth)
                        ->when($periodYear !== null, fn ($yearQuery) => $yearQuery->whereYear('periode_debut', $periodYear))
                )
                ->when($agentZoneIds !== null, fn ($query) => $query->whereHas(
                    'contribuable.contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                ))
                ->orderByDesc('date_echeance')
                ->get()
                ->map(fn (Obligation $obligation) => [
                    'contribuable' => trim(($obligation->contribuable?->nom ?? '').' '.($obligation->contribuable?->prenom ?? '')),
                    'taxe' => $obligation->taxe?->libelle,
                    'periode_debut' => $obligation->periode_debut?->toDateString(),
                    'periode_fin' => $obligation->periode_fin?->toDateString(),
                    'echeance' => $obligation->date_echeance?->toDateString(),
                    'montant_du' => $obligation->montant_du,
                    'statut' => $obligation->statut,
                    'created_at' => $obligation->created_at?->toDateTimeString(),
                ]),
            'payments' => Paiement::query()
                ->with([
                    'obligation.contribuable:id,nom,prenom',
                    'obligation.taxe:id,libelle',
                    'transaction',
                    'recu',
                ])
                ->when(
                    $periodMonth !== null,
                    fn ($query) => $query
                        ->whereMonth('created_at', $periodMonth)
                        ->when($periodYear !== null, fn ($yearQuery) => $yearQuery->whereYear('created_at', $periodYear))
                )
                ->when($periodRange !== null, fn ($query) => $query->whereBetween('created_at', $periodRange))
                ->when(
                    $request->user()->role === 'agent_collecteur',
                    fn ($query) => $query->where('initiateur_id', $request->user()->id)
                )
                ->orderByDesc('created_at')
                ->get()
                ->map(fn (Paiement $paiement) => [
                    'date' => $paiement->created_at?->toDateTimeString(),
                    'contribuable' => trim(
                        ($paiement->obligation?->contribuable?->nom ?? '')
                        .' '
                        .($paiement->obligation?->contribuable?->prenom ?? '')
                    ),
                    'taxe' => $paiement->obligation?->taxe?->libelle,
                    'reference_transaction' => $paiement->transaction?->reference_externe,
                    'operateur' => $paiement->transaction?->operateur,
                    'telephone' => $paiement->transaction?->numero_telephone,
                    'montant' => $paiement->montant,
                    'statut' => $paiement->statut,
                    'numero_recu' => $paiement->recu?->numero_recu,
                ]),
            'late-taxpayers' => Obligation::query()
                ->with(['taxe:id,libelle', 'contribuable:id,nom,prenom'])
                ->when(
                    $periodMonth !== null,
                    fn ($query) => $query
                        ->whereMonth('date_echeance', $periodMonth)
                        ->when($periodYear !== null, fn ($yearQuery) => $yearQuery->whereYear('date_echeance', $periodYear))
                )
                ->when(
                    $periodRange !== null,
                    fn ($query) => $query
                        ->whereDate('date_echeance', '>=', $periodRange[0]->toDateString())
                        ->whereDate('date_echeance', '<=', $periodRange[1]->toDateString())
                )
                ->when($agentZoneIds !== null, fn ($query) => $query->whereHas(
                    'contribuable.contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                ))
                ->whereDate('date_echeance', '<', today())
                ->whereNotIn('statut', ['annulee', 'exoneree'])
                ->orderBy('date_echeance')
                ->get()
                ->map(fn (Obligation $obligation) => [
                    'contribuable' => trim(($obligation->contribuable?->nom ?? '').' '.($obligation->contribuable?->prenom ?? '')),
                    'taxe' => $obligation->taxe?->libelle,
                    'echeance' => $obligation->date_echeance?->toDateString(),
                    'montant_du' => $obligation->montant_du,
                    'statut' => $obligation->statut,
                    'created_at' => $obligation->created_at?->toDateTimeString(),
                ]),
            'taxes' => $this->taxReportRows($request, $periodRange, $agentZoneIds, true),
            'controls' => Controle::query()
                ->with(['agent.user:id,nom,prenom', 'contribuable:id,nom,prenom'])
                ->when(
                    $periodMonth !== null,
                    fn ($query) => $query
                        ->whereMonth('effectue_at', $periodMonth)
                        ->when($periodYear !== null, fn ($yearQuery) => $yearQuery->whereYear('effectue_at', $periodYear))
                )
                ->when($periodRange !== null, fn ($query) => $query->whereBetween('effectue_at', $periodRange))
                ->when(
                    $agentZoneIds !== null,
                    fn ($query) => $query->where('agent_id', $request->user()->agent?->id)
                )
                ->orderByDesc('effectue_at')
                ->get()
                ->map(fn (Controle $controle) => [
                    'date' => $controle->effectue_at?->toDateTimeString(),
                    'agent' => trim(($controle->agent?->nom ?? '').' '.($controle->agent?->prenom ?? '')),
                    'contribuable' => trim(($controle->contribuable?->nom ?? '').' '.($controle->contribuable?->prenom ?? '')),
                    'statut' => $controle->statut,
                    'observation' => $controle->observation,
                    'created_at' => $controle->created_at?->toDateTimeString(),
                ]),
            'agents' => Agent::query()
                ->whereHas('user', fn ($query) => $query->where('role', 'agent_collecteur'))
                ->when($periodRange !== null, fn ($query) => $query->whereHas(
                    'user',
                    fn ($userQuery) => $userQuery->whereBetween('created_at', $periodRange)
                ))
                ->when(
                    $agentZoneIds !== null,
                    fn ($query) => $query->where('user_id', $request->user()->id)
                )
                ->with(['user:id,nom,prenom,email,is_active,created_at'])
                ->withCount('controles')
                ->get()
                ->sortBy('nom')
                ->values()
                ->map(fn (Agent $agent) => [
                    'agent' => trim(($agent->nom ?? '').' '.($agent->prenom ?? '')),
                    'email' => $agent->email,
                    'actif' => $agent->is_active,
                    'nombre_controles' => $agent->controles_count,
                    'created_at' => $agent->user?->created_at?->toDateTimeString(),
                ]),
            'zones' => User::query()
                ->where('role', 'contribuables')
                ->whereHas('contribuable')
                ->when($agentZoneIds !== null, fn ($query) => $query->whereHas(
                    'contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                ))
                ->when($periodRange !== null, fn ($query) => $query->whereBetween('created_at', $periodRange))
                ->with('contribuable.zone')
                ->get()
                ->groupBy(fn (User $user) => $user->contribuable?->zone?->nom ?? 'Sans zone')
                ->map(fn (Collection $users, string $zone) => [
                    'zone' => $zone,
                    'contribuables' => $users->count(),
                    'created_at' => $users->pluck('created_at')->filter()->min()?->toDateTimeString(),
                ])
                ->values(),
            'audit' => AuditLog::query()
                ->with('actor:id,nom,prenom')
                ->when(
                    $periodMonth !== null,
                    fn ($query) => $query
                        ->whereMonth('created_at', $periodMonth)
                        ->when($periodYear !== null, fn ($yearQuery) => $yearQuery->whereYear('created_at', $periodYear))
                )
                ->when($periodRange !== null, fn ($query) => $query->whereBetween('created_at', $periodRange))
                ->orderByDesc('created_at')
                ->get()
                ->map(fn (AuditLog $log) => [
                    'date' => $log->created_at?->toDateTimeString(),
                    'acteur' => trim(($log->actor?->nom ?? '').' '.($log->actor?->prenom ?? '')),
                    'action' => $log->action,
                    'description' => $log->description,
                ]),
        };
    }

    private function taxReportRows(
        Request $request,
        ?array $periodRange,
        ?Collection $agentZoneIds,
        bool $filterTaxCreationDate,
    ): Collection {
        $obligationConstraints = fn ($query) => $query
            ->when(
                $periodRange !== null,
                fn ($obligations) => $obligations->whereBetween('created_at', $periodRange)
            )
            ->when(
                $agentZoneIds !== null,
                fn ($obligations) => $obligations->whereHas(
                    'contribuable.contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                )
            );

        $taxes = Taxe::query()
            ->with('periodicite:id,libelle,frequence')
            ->withSum(['obligations as budget_previsionnel' => $obligationConstraints], 'montant_du')
            ->when(
                $filterTaxCreationDate && $periodRange !== null,
                fn ($query) => $query->whereBetween('created_at', $periodRange)
            )
            ->orderBy('libelle')
            ->get([
                'id',
                'code',
                'libelle',
                'nature',
                'type_montant',
                'montant_fixe',
                'regle_calcul',
                'base_calcul',
                'tarif_unitaire',
                'periodicite_id',
                'is_active',
                'created_at',
            ]);

        $recettesByTaxe = Paiement::query()
            ->join('obligations', 'paiements.obligation_id', '=', 'obligations.id')
            ->where('paiements.statut', 'succes')
            ->when(
                $periodRange !== null,
                fn ($query) => $query->whereBetween('paiements.created_at', $periodRange)
            )
            ->when(
                $agentZoneIds !== null,
                fn ($query) => $query
                    ->where('paiements.initiateur_id', $request->user()->id)
                    ->whereHas(
                        'obligation.contribuable.contribuable',
                        fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                    )
            )
            ->groupBy('obligations.taxe_id')
            ->selectRaw('obligations.taxe_id, SUM(paiements.montant) AS total')
            ->pluck('total', 'obligations.taxe_id');

        return $taxes->map(fn (Taxe $taxe) => [
            'id' => $taxe->id,
            'code' => $taxe->code,
            'libelle' => $taxe->libelle,
            'nature' => $taxe->nature,
            'type_montant' => $taxe->type_montant,
            'montant_fixe' => $taxe->montant_fixe,
            'regle_calcul' => $taxe->regle_calcul,
            'base_calcul' => $taxe->base_calcul,
            'tarif_unitaire' => $taxe->tarif_unitaire,
            'budget_previsionnel' => $this->decimalString($taxe->budget_previsionnel),
            'recettes_encaissees' => $this->decimalString($recettesByTaxe->get($taxe->id)),
            'periodicite' => $taxe->periodicite?->libelle,
            'frequence' => $taxe->periodicite?->frequence,
            'actif' => $taxe->is_active,
            'created_at' => $taxe->created_at?->toDateTimeString(),
        ])->values();
    }

    private function decimalString(mixed $amount): string
    {
        [$integer, $fraction] = array_pad(explode('.', (string) ($amount ?? '0'), 2), 2, '');

        return $integer.'.'.str_pad(substr($fraction, 0, 2), 2, '0');
    }

    private function csvSafe(mixed $value): string
    {
        $value = (string) ($value ?? '');

        return preg_match('/^[\s]*[=+\-@]/u', $value) === 1
            ? "'".$value
            : $value;
    }
}
