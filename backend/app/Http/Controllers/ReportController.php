<?php

namespace App\Http\Controllers;

use App\Models\Agent;
use App\Models\AuditLog;
use App\Models\Controle;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\Taxe;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    private const REPORTS = [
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

        $agentZoneIds = null;
        if ($request->user()->role === 'agent_collecteur') {
            $agent = $request->user()->agent;
            abort_unless($agent !== null, 403);
            $agentZoneIds = $agent->zonesAssignees()->pluck('zones.id');
        }

        return match ($report) {
            'taxpayers' => User::query()
                ->where('role', 'contribuables')
                ->with('contribuable.contribuableType', 'contribuable.zone', 'contribuable.marche')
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
                ]),
            'obligations' => Obligation::query()
                ->with(['taxe:id,libelle', 'contribuable:id,nom,prenom'])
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
                ]),
            'payments' => Paiement::query()
                ->with([
                    'obligation.contribuable:id,nom,prenom',
                    'obligation.taxe:id,libelle',
                    'transaction',
                    'recu',
                ])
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
                ]),
            'taxes' => Taxe::query()
                ->with('periodicite:id,libelle,frequence')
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
                ])
                ->map(fn (Taxe $taxe) => [
                    'code' => $taxe->code,
                    'libelle' => $taxe->libelle,
                    'nature' => $taxe->nature,
                    'montant_fixe' => $taxe->montant_fixe,
                    'regle_calcul' => $taxe->regle_calcul,
                    'base_calcul' => $taxe->base_calcul,
                    'tarif_unitaire' => $taxe->tarif_unitaire,
                    'periodicite' => $taxe->periodicite?->libelle,
                    'frequence' => $taxe->periodicite?->frequence,
                    'actif' => $taxe->is_active,
                ]),
            'controls' => Controle::query()
                ->with(['agent.user:id,nom,prenom', 'contribuable:id,nom,prenom'])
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
                ]),
            'agents' => Agent::query()
                ->whereHas('user', fn ($query) => $query->where('role', 'agent_collecteur'))
                ->when(
                    $agentZoneIds !== null,
                    fn ($query) => $query->where('user_id', $request->user()->id)
                )
                ->with(['user:id,nom,prenom,email,is_active'])
                ->withCount('controles')
                ->get()
                ->sortBy('nom')
                ->values()
                ->map(fn (Agent $agent) => [
                    'agent' => trim(($agent->nom ?? '').' '.($agent->prenom ?? '')),
                    'email' => $agent->email,
                    'actif' => $agent->is_active,
                    'nombre_controles' => $agent->controles_count,
                ]),
            'zones' => User::query()
                ->where('role', 'contribuables')
                ->whereHas('contribuable')
                ->when($agentZoneIds !== null, fn ($query) => $query->whereHas(
                    'contribuable',
                    fn ($profile) => $profile->whereIn('zone_id', $agentZoneIds)
                ))
                ->with('contribuable.zone')
                ->get()
                ->groupBy(fn (User $user) => $user->contribuable?->zone?->nom ?? 'Sans zone')
                ->map(fn (Collection $users, string $zone) => [
                    'zone' => $zone,
                    'contribuables' => $users->count(),
                ])
                ->values(),
            'audit' => AuditLog::query()
                ->with('actor:id,nom,prenom')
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

    private function csvSafe(mixed $value): string
    {
        $value = (string) ($value ?? '');

        return preg_match('/^[\s]*[=+\-@]/u', $value) === 1
            ? "'".$value
            : $value;
    }
}
