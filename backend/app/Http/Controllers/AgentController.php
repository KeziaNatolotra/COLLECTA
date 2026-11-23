<?php

namespace App\Http\Controllers;

use App\Models\Agent;
use App\Models\AuditLog;
use App\Models\Controle;
use App\Models\Paiement;
use App\Models\User;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AgentController extends Controller
{
    public function index(Request $request)
    {
        $query = Agent::query()
            ->join('users', 'agents.user_id', '=', 'users.id')
            ->select('agents.*')
            ->where('users.role', 'agent_collecteur')
            ->with(['user:id,nom,prenom,email,role,reference,is_active', 'zonesAssignees']);

        if ($request->user()->role === 'agent_collecteur') {
            $query->where('user_id', $request->user()->id);
        }

        return response()->json(ApiPagination::forRequest(
            $query->orderBy('users.nom')->orderBy('users.prenom')->orderBy('agents.id'),
            $request
        ));
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'prenom' => ['nullable', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $agent = DB::transaction(function () use ($request, $validated): Agent {
            $user = User::create([
                ...$validated,
                'role' => 'agent_collecteur',
                'is_active' => true,
            ]);
            $agent = $user->agent()->firstOrFail();

            AuditLog::create([
                'actor_id' => $request->user()->id,
                'action' => 'agent.created',
                'subject_type' => Agent::class,
                'subject_id' => $agent->id,
                'description' => 'Création d’un profil agent et de son compte.',
                'ip_address' => $request->ip(),
            ]);

            return $agent->load(['user:id,nom,prenom,email,role,reference,is_active', 'zonesAssignees']);
        });

        return response()->json([
            'agent' => $agent,
        ], 201);
    }

    public function show(Request $request, Agent $agent)
    {
        $agent->load(['user:id,nom,prenom,email,role,reference,is_active', 'zonesAssignees']);
        $this->ensureAgent($agent);

        if ($request->user()->role === 'agent_collecteur' && $request->user()->id !== $agent->user_id) {
            abort(404);
        }

        return response()->json(['agent' => $agent]);
    }

    public function update(Request $request, Agent $agent)
    {
        $this->ensureAgent($agent);
        $user = $agent->user;

        $validated = $request->validate([
            'nom' => ['sometimes', 'required', 'string', 'max:255'],
            'prenom' => ['nullable', 'string', 'max:255'],
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($user->id),
            ],
            'password' => ['nullable', 'string', 'min:8', 'confirmed'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        if (empty($validated['password'])) {
            unset($validated['password']);
        }

        $before = $user->only(['nom', 'prenom', 'email', 'is_active']);
        $user->update($validated);

        AuditLog::create([
            'actor_id' => $request->user()->id,
            'action' => 'agent.updated',
            'subject_type' => Agent::class,
            'subject_id' => $agent->id,
            'description' => 'Modification du profil et du compte agent.',
            'old_values' => $before,
            'new_values' => $user->only(['nom', 'prenom', 'email', 'is_active']),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'agent' => $agent->fresh()->load(['user:id,nom,prenom,email,role,reference,is_active', 'zonesAssignees']),
        ]);
    }

    public function zones(Request $request, Agent $agent)
    {
        $this->ensureAgent($agent);

        if ($request->user()->role === 'agent_collecteur' && $request->user()->id !== $agent->user_id) {
            abort(404);
        }

        return response()->json([
            'agent_id' => $agent->id,
            'zones' => $agent->zonesAssignees()->orderBy('nom')->get(),
        ]);
    }

    public function syncZones(Request $request, Agent $agent)
    {
        $this->ensureAgent($agent);

        $validated = $request->validate([
            'zone_ids' => ['present', 'array'],
            'zone_ids.*' => ['integer', 'distinct', 'exists:zones,id'],
        ]);

        $before = $agent->zonesAssignees()->pluck('zones.id')->all();
        $agent->zonesAssignees()->sync($validated['zone_ids']);
        $after = $agent->zonesAssignees()->pluck('zones.id')->all();

        AuditLog::create([
            'actor_id' => $request->user()->id,
            'action' => 'agent.zones_synced',
            'subject_type' => Agent::class,
            'subject_id' => $agent->id,
            'description' => 'Modification des zones affectées à un agent.',
            'old_values' => ['zone_ids' => $before],
            'new_values' => ['zone_ids' => $after],
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'agent_id' => $agent->id,
            'zones' => $agent->zonesAssignees()->orderBy('nom')->get(),
        ]);
    }

    public function activity(Request $request, Agent $agent)
    {
        $this->ensureAgent($agent);

        if ($request->user()->role === 'agent_collecteur' && $request->user()->id !== $agent->user_id) {
            abort(404);
        }

        $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
        ]);

        $controls = DB::table('controles')
            ->leftJoin('users as control_users', 'control_users.id', '=', 'controles.contribuable_id')
            ->leftJoin('contribuables as control_profiles', 'control_profiles.user_id', '=', 'control_users.id')
            ->where('controles.agent_id', $agent->id)
            ->select([
                'controles.id',
                'controles.effectue_at as date',
                'controles.statut',
                'controles.observation as description',
                'control_profiles.raison_sociale as contribuable_raison_sociale',
                'control_users.nom as contribuable_nom',
                'control_users.prenom as contribuable_prenom',
            ])
            ->selectRaw('? as type, NULL as montant', ['controle']);

        $collections = DB::table('paiements')
            ->join('obligations', 'obligations.id', '=', 'paiements.obligation_id')
            ->leftJoin('users as collection_users', 'collection_users.id', '=', 'obligations.contribuable_id')
            ->leftJoin('contribuables as collection_profiles', 'collection_profiles.user_id', '=', 'collection_users.id')
            ->leftJoin('taxes as collection_taxes', 'collection_taxes.id', '=', 'obligations.taxe_id')
            ->where('paiements.initiateur_id', $agent->user_id)
            ->select([
                'paiements.id',
                'paiements.created_at as date',
                'paiements.statut',
                'collection_taxes.libelle as description',
                'collection_profiles.raison_sociale as contribuable_raison_sociale',
                'collection_users.nom as contribuable_nom',
                'collection_users.prenom as contribuable_prenom',
            ])
            ->selectRaw('? as type, paiements.montant as montant', ['collecte']);

        $activities = DB::query()
            ->fromSub($controls->unionAll($collections), 'agent_activities')
            ->select('agent_activities.*')
            ->orderByDesc('agent_activities.date')
            ->orderByDesc('agent_activities.id')
            ->orderBy('agent_activities.type')
            ->simplePaginate(ApiPagination::PER_PAGE);

        $controlCount = Controle::query()
            ->where('agent_id', $agent->id)
            ->count();
        $collectionCount = Paiement::query()
            ->where('initiateur_id', $agent->user_id)
            ->count();

        return response()->json([
            'activities' => collect($activities->items())
                ->map(static fn (object $activity): array => [
                    'id' => (int) $activity->id,
                    'type' => $activity->type,
                    'montant' => $activity->montant,
                    'date' => $activity->date,
                    'contribuable' => [
                        'raison_sociale' => $activity->contribuable_raison_sociale,
                        'nom' => $activity->contribuable_nom,
                        'prenom' => $activity->contribuable_prenom,
                    ],
                    'description' => $activity->description,
                    'statut' => $activity->statut,
                ])
                ->values(),
            'summary' => [
                'total_activities' => $controlCount + $collectionCount,
                'collectes' => $collectionCount,
                'controles' => $controlCount,
            ],
            'pagination' => [
                'current_page' => $activities->currentPage(),
                'has_more_pages' => $activities->hasMorePages(),
            ],
        ]);
    }

    private function ensureAgent(Agent $agent): void
    {
        abort_unless($agent->user?->role === 'agent_collecteur', 404);
    }
}
