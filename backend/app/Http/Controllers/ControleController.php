<?php

namespace App\Http\Controllers;

use App\Models\Agent;
use App\Models\AuditLog;
use App\Models\Controle;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\QrCode;
use App\Models\Taxe;
use App\Models\User;
use App\Notifications\SyncCompletedNotification;
use App\Support\ApiPagination;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;

class ControleController extends Controller
{
    public function index(Request $request)
    {
        $query = Controle::query()->with([
            'agent.user:id,nom,prenom,email,is_active',
            'contribuable.contribuable',
        ]);

        if ($request->user()->role === 'agent_collecteur') {
            $query->where('agent_id', $request->user()->agent?->id);
        }

        if ($request->filled('statut')) {
            $query->where('statut', $request->string('statut')->toString());
        }

        return response()->json($query->orderByDesc('effectue_at')->simplePaginate(ApiPagination::PER_PAGE));
    }

    public function store(Request $request)
    {
        $validated = $request->validate($this->rules());
        $control = $this->record(
            $this->currentAgent($request->user()),
            $request->user(),
            $validated,
            $request
        );

        if ($control['conflict']) {
            return response()->json(['message' => __($control['conflict'])], 409);
        }

        return response()->json(['controle' => $control['controle']], 201);
    }

    public function show(Request $request, Controle $controle)
    {
        $this->authorizeAgentScope($request->user(), $controle);

        return response()->json([
            'controle' => $controle->load([
                'agent.user:id,nom,prenom,email,is_active',
                'contribuable.contribuable',
            ]),
        ]);
    }

    public function anomalies(Request $request)
    {
        $query = Controle::query()
            ->with(['agent.user:id,nom,prenom,email,is_active', 'contribuable.contribuable'])
            ->where('statut', 'anomalie');

        if ($request->user()->role === 'agent_collecteur') {
            $query->where('agent_id', $request->user()->agent?->id);
        }

        return response()->json($query->orderByDesc('effectue_at')->simplePaginate(ApiPagination::PER_PAGE));
    }

    public function cache(Request $request)
    {
        $agent = $this->currentAgent($request->user());

        $zoneIds = $agent->zonesAssignees()->pluck('zones.id');
        $taxpayers = User::query()
            ->where('role', 'contribuables')
            ->where('is_active', true)
            ->whereHas('contribuable', fn ($query) => $query->whereIn('zone_id', $zoneIds))
            ->with([
                'contribuable:id,user_id,reference,raison_sociale,activite,statut,zone_id',
                'contribuable.qrCodes' => fn ($query) => $query
                    ->where('is_active', true)
                    ->select(['id', 'contribuable_id', 'code']),
                'contribuable.zone:id,nom',
            ])
            ->select(['id', 'nom', 'prenom'])
            ->orderBy('id')
            ->get();

        return response()->json([
            'synced_at' => now()->toIso8601String(),
            'taxpayers' => $taxpayers,
        ]);
    }

    public function mobileOfflineData(Request $request)
    {
        $agent = $this->currentAgent($request->user());
        $zones = $agent->zonesAssignees()
            ->orderBy('zones.nom')
            ->get(['zones.id', 'zones.nom']);
        $zoneIds = $zones->modelKeys();

        $taxpayers = User::query()
            ->where('role', 'contribuables')
            ->where('is_active', true)
            ->whereHas('contribuable', fn ($query) => $query->whereIn('zone_id', $zoneIds))
            ->with([
                'contribuable:id,user_id,reference,raison_sociale,activite,statut,zone_id,contribuables_type_id',
                'contribuable.contribuableType:id,nom',
                'contribuable.qrCodes' => fn ($query) => $query
                    ->where('is_active', true)
                    ->select(['id', 'contribuable_id', 'code']),
                'obligations' => fn ($query) => $query
                    ->with('taxe:id,libelle,penalite_type,penalite_valeur')
                    ->select([
                        'id',
                        'contribuable_id',
                        'taxe_id',
                        'montant_du',
                        'montant_paye',
                        'montant_exonere',
                        'penalite',
                        'statut',
                        'date_echeance',
                    ])
                    ->orderBy('date_echeance'),
            ])
            ->select(['id', 'nom', 'prenom'])
            ->orderBy('id')
            ->get();

        $contribuables = $taxpayers->map(function (User $taxpayer): array {
            $profile = $taxpayer->contribuable;
            $obligations = $taxpayer->obligations
                ->map(fn (Obligation $obligation): array => [
                    'id' => $obligation->id,
                    'libelle' => $obligation->taxe?->libelle,
                    'montant_du' => $obligation->montant_du,
                    'montant_paye' => $obligation->montant_paye,
                    'montant_exonere' => $obligation->montant_exonere,
                    'penalite' => $obligation->penalite,
                    'reste_a_payer' => $obligation->reste_a_payer,
                    'statut' => $obligation->statut,
                    'date_echeance' => $obligation->date_echeance?->toDateString(),
                    'penalite_type' => $obligation->taxe?->penalite_type,
                    'penalite_valeur' => $obligation->taxe?->penalite_valeur,
                ])
                ->values()
                ->all();

            return [
                'code' => $profile->qrCodes->first()?->code,
                'fiche' => [
                    'valide' => true,
                    'contribuable' => [
                        'id' => $taxpayer->id,
                        'nom' => $taxpayer->nom,
                        'prenom' => $taxpayer->prenom,
                        'reference' => $profile->reference,
                        'zone_id' => $profile->zone_id,
                        'raison_sociale' => $profile->raison_sociale,
                        'activite' => $profile->activite,
                        'type' => $profile->contribuableType?->nom,
                    ],
                    'obligations' => $obligations,
                    'taxes' => $obligations,
                ],
            ];
        });

        $taxes = Taxe::query()
            ->where('is_active', true)
            ->with('periodicite:id,libelle')
            ->get([
                'id',
                'libelle',
                'montant_fixe',
                'periodicite_id',
                'delai_paiement_jours',
                'penalite_type',
                'penalite_valeur',
            ])
            ->map(fn (Taxe $taxe): array => [
                'id' => $taxe->id,
                'libelle' => $taxe->libelle,
                'montant_fixe' => $taxe->montant_fixe,
                'periodicite' => $taxe->periodicite?->libelle,
                'periodicite_id' => $taxe->periodicite_id,
                'delai_paiement_jours' => $taxe->delai_paiement_jours,
                'penalite_type' => $taxe->penalite_type,
                'penalite_valeur' => $taxe->penalite_valeur,
            ])
            ->values();

        $controles = Controle::query()
            ->where('agent_id', $agent->id)
            ->with([
                'contribuable:id,nom,prenom',
                'contribuable.contribuable:id,user_id,reference,zone_id',
            ])
            ->orderByDesc('effectue_at')
            ->get([
                'id',
                'client_operation_id',
                'agent_id',
                'contribuable_id',
                'statut',
                'observation',
                'latitude',
                'longitude',
                'effectue_at',
            ]);

        $paiements = Paiement::query()
            ->where('initiateur_id', $request->user()->id)
            ->with([
                'obligation:id,contribuable_id,taxe_id,date_echeance,periode_debut,periode_fin',
                'obligation.contribuable:id,nom,prenom',
                'obligation.contribuable.contribuable:id,user_id,reference,zone_id',
                'obligation.taxe:id,libelle',
            ])
            ->orderByDesc('created_at')
            ->get([
                'id',
                'obligation_id',
                'initiateur_id',
                'montant',
                'moyen',
                'statut',
                'motif_refus',
                'virement_reference',
                'virement_effectue_at',
                'created_at',
            ]);

        return response()->json([
            'zones' => $zones->map(fn ($zone): array => [
                'id' => $zone->id,
                'nom' => $zone->nom,
            ])->values(),
            'contribuables' => $contribuables,
            'taxes' => $taxes,
            'controles' => $controles,
            'paiements' => $paiements,
            'synchronise_at' => now()->toIso8601String(),
        ]);
    }

    public function sync(Request $request)
    {
        $agentUser = $request->user();
        $agent = $this->currentAgent($agentUser);

        $validated = $request->validate([
            'operations' => ['required', 'array', 'min:1', 'max:100'],
        ]);

        $results = [];

        foreach ($validated['operations'] as $index => $operation) {
            $validator = Validator::make($operation, $this->rules());

            if ($validator->fails()) {
                $results[] = [
                    'index' => $index,
                    'client_operation_id' => $operation['client_operation_id'] ?? null,
                    'status' => 'conflict',
                    'errors' => $validator->errors(),
                ];

                continue;
            }

            $result = $this->record($agent, $agentUser, $validator->validated(), $request);
            $results[] = [
                'index' => $index,
                'client_operation_id' => $operation['client_operation_id'],
                'status' => $result['conflict'] ? 'conflict' : ($result['created'] ? 'synchronized' : 'duplicate'),
                'message' => __($result['conflict']),
                'controle' => $result['controle'],
            ];
        }

        $synchronizedCount = collect($results)
            ->whereIn('status', ['synchronized', 'duplicate'])
            ->count();
        if (
            $synchronizedCount > 0
            && ($agentUser->notificationSettings?->preferences['sync_result'] ?? true)
        ) {
            $agentUser->notify(new SyncCompletedNotification($synchronizedCount));
        }

        return response()->json([
            'processed' => count($results),
            'results' => $results,
        ]);
    }

    public function history(Request $request)
    {
        $agent = $this->currentAgent($request->user());

        return response()->json(
            Controle::query()
                ->where('agent_id', $agent->id)
                ->orderByDesc('effectue_at')
                ->simplePaginate(ApiPagination::PER_PAGE)
        );
    }

    private function rules(): array
    {
        return [
            'client_operation_id' => ['required', 'uuid'],
            'qr_code' => ['required', 'string', 'max:80'],
            'statut' => [
                'required',
                Rule::in([
                    'conforme',
                    'paiement_a_effectuer',
                    'retard',
                    'non_identifie',
                    'anomalie',
                    'a_suivre',
                ]),
            ],
            'observation' => ['nullable', 'string', 'max:2000'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'effectue_at' => ['required', 'date'],
        ];
    }

    private function record(Agent $agent, User $actor, array $data, Request $request): array
    {
        $existing = Controle::query()
            ->where('client_operation_id', $data['client_operation_id'])
            ->first();

        if ($existing) {
            if ($existing->agent_id !== $agent->id) {
                return ['controle' => null, 'created' => false, 'conflict' => 'Identifiant d’opération déjà utilisé.'];
            }

            return ['controle' => $existing, 'created' => false, 'conflict' => null];
        }

        $qrCode = QrCode::query()
            ->with('contribuable.user')
            ->where('code', $data['qr_code'])
            ->where('is_active', true)
            ->first();

        if (! $qrCode || ! $qrCode->contribuable?->user) {
            return ['controle' => null, 'created' => false, 'conflict' => 'QR Code inconnu ou désactivé.'];
        }

        $zoneIds = $agent->zonesAssignees()->pluck('zones.id');

        if (! $zoneIds->contains($qrCode->contribuable->zone_id)) {
            return ['controle' => null, 'created' => false, 'conflict' => 'Ce contribuable n’appartient pas aux zones affectées à l’agent.'];
        }

        try {
            $controle = Controle::query()->create([
                ...$data,
                'agent_id' => $agent->id,
                'contribuable_id' => $qrCode->contribuable->user_id,
                'effectue_at' => Carbon::parse($data['effectue_at']),
                'synchronise_at' => now(),
            ]);
        } catch (UniqueConstraintViolationException $exception) {
            $existing = Controle::query()
                ->where('client_operation_id', $data['client_operation_id'])
                ->first();

            if (! $existing || $existing->agent_id !== $agent->id) {
                throw $exception;
            }

            return ['controle' => $existing, 'created' => false, 'conflict' => null];
        }

        AuditLog::create([
            'actor_id' => $actor->id,
            'action' => 'controle.created',
            'subject_type' => Controle::class,
            'subject_id' => $controle->id,
            'description' => 'Enregistrement d’un contrôle terrain.',
            'new_values' => [
                'statut' => $controle->statut,
                'contribuable_id' => $controle->contribuable_id,
            ],
            'ip_address' => $request->ip(),
        ]);

        return ['controle' => $controle, 'created' => true, 'conflict' => null];
    }

    private function authorizeAgentScope(User $user, Controle $controle): void
    {
        abort_unless(
            $user->role !== 'agent_collecteur' || $controle->agent_id === $user->agent?->id,
            404
        );
    }

    private function currentAgent(User $user): Agent
    {
        $agent = $user->agent;
        abort_unless($user->role === 'agent_collecteur' && $agent !== null, 403);

        return $agent;
    }
}
