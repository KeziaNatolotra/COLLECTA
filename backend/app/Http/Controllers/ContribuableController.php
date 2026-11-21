<?php

namespace App\Http\Controllers;

use App\Models\Contribuable;
use App\Models\ContribuableChangeRequest;
use App\Models\ContribuableType;
use App\Models\Fokontany;
use App\Models\Marche;
use App\Models\User;
use App\Models\Zone;
use App\Notifications\ContribuableChangeNotification;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ContribuableController extends Controller
{
    /**
     * =========================================================
     * OPTIONS POUR LE FORMULAIRE
     * =========================================================
     */
    public function types()
    {
        return response()->json(
            ContribuableType::orderBy('nom')->get()
        );
    }

    public function options()
    {
        return response()->json([
            'fokontany' => Fokontany::orderBy('nom')->get(),
            'zones' => Zone::orderBy('nom')->get(),
            'marches' => Marche::orderBy('nom')->get(),
            'contribuables_types' => DB::table('contribuables_types')
                ->orderBy('nom')
                ->get(),
        ]);
    }

    /**
     * =========================================================
     * LISTE DES CONTRIBUABLES
     * =========================================================
     */
    public function index(Request $request)
    {
        $query = User::where('role', 'contribuables')
            ->with([
                'contribuable',
                'contribuable.contribuableType',
                'contribuable.fokontany',
                'contribuable.zone',
                'contribuable.marche',
            ]);

        if ($request->user()->role === 'contribuables') {
            $query->whereKey($request->user()->id);
        } elseif (! $request->user()->hasPermission('contribuables.view')) {
            return response()->json([
                'message' => __('Vous ne pouvez pas consulter les contribuables.'),
            ], 403);
        }

        $statistics = (clone $query)
            ->setEagerLoads([])
            ->reorder()
            ->select('is_active')
            ->selectRaw('COUNT(*) as total')
            ->groupBy('is_active')
            ->get()
            ->mapWithKeys(fn (User $user): array => [
                (int) $user->is_active => (int) $user->total,
            ]);
        $results = ApiPagination::forRequest(
            $query->orderBy('nom')->orderBy('prenom')->orderBy('id'),
            $request
        );

        return response()->json([
            'contribuables' => ApiPagination::items($results),
            'pagination' => ApiPagination::metadata($results),
            'counts' => [
                'total' => $statistics->sum(),
                'active' => $statistics->get(1, 0),
                'inactive' => $statistics->get(0, 0),
            ],
            'pending_change_request' => $request->user()->role === 'contribuables'
                ? ContribuableChangeRequest::query()
                    ->where('user_id', $request->user()->id)
                    ->where('status', 'pending')
                    ->latest()
                    ->first()
                : null,
        ]);
    }

    /**
     * =========================================================
     * CRÉER UN COMPTE + PROFIL CONTRIBUABLE
     * =========================================================
     */
    public function store(Request $request)
    {
        if ($request->user()->role !== 'responsable_commune') {
            return response()->json([
                'message' => __('Seul le responsable de la commune peut créer un contribuable.'),
            ], 403);
        }

        $validated = $request->validate([

            // ==========================
            // COMPTE USER
            // ==========================
            'nom' => [
                'required',
                'string',
                'max:255',
            ],

            'prenom' => [
                'nullable',
                'string',
                'max:255',
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                'unique:users,email',
            ],

            'password' => [
                'required',
                'string',
                'min:8',
                'confirmed',
            ],

            // ==========================
            // CONTRIBUABLE
            // ==========================
            'raison_sociale' => [
                'nullable',
                'string',
                'max:255',
            ],

            'cin' => [
                'nullable',
                'string',
                'max:50',
            ],

            'nif' => [
                'nullable',
                'string',
                'max:50',
            ],

            'stat' => [
                'nullable',
                'string',
                'max:50',
            ],

            'telephone' => [
                'nullable',
                'string',
                'max:30',
            ],

            'adresse' => [
                'nullable',
                'string',
                'max:255',
            ],

            'fokontany_id' => [
                'nullable',
                'integer',
                'exists:fokontany,id',
            ],

            /*
             * IMPORTANT :
             * Le type est obligatoire car la colonne
             * contribuables_type_id n'accepte pas NULL.
             */
            'contribuables_type_id' => [
                'required',
                'integer',
                'exists:contribuables_types,id',
            ],

            'zone_id' => [
                'nullable',
                'integer',
                'exists:zones,id',
            ],

            'marche_id' => [
                'nullable',
                'integer',
                'exists:marches,id',
            ],

            'activite' => [
                'nullable',
                'string',
                'max:255',
            ],

            'emplacement' => [
                'nullable',
                'string',
                'max:255',
            ],

            'date_inscription' => [
                'nullable',
                'date',
            ],

            'statut' => [
                'nullable',
                Rule::in([
                    'actif',
                    'inactif',
                    'suspendu',
                ]),
            ],
        ]);

        $result = DB::transaction(function () use ($validated) {

            // ==========================
            // USER
            // ==========================
            $user = User::create([
                'nom' => $validated['nom'],
                'prenom' => $validated['prenom'] ?? null,
                'email' => $validated['email'],
                'password' => $validated['password'],
                'role' => 'contribuables',
                'is_active' => true,
            ]);

            // ==========================
            // PROFIL CONTRIBUABLE
            // ==========================
            Contribuable::create([
                'user_id' => $user->id,

                'raison_sociale' => $validated['raison_sociale'] ?? null,

                'cin' => $validated['cin'] ?? null,

                'nif' => $validated['nif'] ?? null,

                'stat' => $validated['stat'] ?? null,

                'telephone' => $validated['telephone'] ?? null,

                'adresse' => $validated['adresse'] ?? null,

                'fokontany_id' => $validated['fokontany_id'] ?? null,

                /*
                 * IMPORTANT :
                 * Ici la valeur est maintenant obligatoire.
                 */
                'contribuables_type_id' => $validated['contribuables_type_id'],

                'zone_id' => $validated['zone_id'] ?? null,

                'marche_id' => $validated['marche_id'] ?? null,

                'activite' => $validated['activite'] ?? null,

                'emplacement' => $validated['emplacement'] ?? null,

                'date_inscription' => $validated['date_inscription'] ?? now(),

                'statut' => $validated['statut'] ?? 'actif',
            ]);

            return $user->load([
                'contribuable',
                'contribuable.contribuableType',
                'contribuable.fokontany',
                'contribuable.zone',
                'contribuable.marche',
            ]);
        });

        return response()->json([
            'message' => __('Contribuable créé avec succès.'),
            'contribuable' => $result,
        ], 201);
    }

    /**
     * =========================================================
     * AFFICHER UN CONTRIBUABLE
     * =========================================================
     */
    public function show(Request $request, $id)
    {
        $user = User::where('id', $id)
            ->where('role', 'contribuables')
            ->with([
                'contribuable',
                'contribuable.contribuableType',
                'contribuable.fokontany',
                'contribuable.zone',
                'contribuable.marche',
            ])
            ->first();

        if (! $user) {
            return response()->json([
                'message' => __('Contribuable introuvable.'),
            ], 404);
        }

        if ($request->user()->role !== 'contribuables'
            && ! $request->user()->hasPermission('contribuables.view')) {
            return response()->json([
                'message' => __('Vous ne pouvez pas consulter ce contribuable.'),
            ], 403);
        }

        if ($request->user()->role === 'contribuables'
            && $request->user()->id !== $user->id) {
            return response()->json([
                'message' => __('Vous ne pouvez consulter que votre propre dossier.'),
            ], 403);
        }

        return response()->json([
            'contribuable' => $user,
        ], 200);
    }

    /**
     * =========================================================
     * MODIFIER UN CONTRIBUABLE
     * =========================================================
     */
    public function update(Request $request, $id)
    {
        $user = User::where('role', 'contribuables')
            ->with('contribuable')
            ->findOrFail($id);

        $actor = $request->user();

        if ($actor->role === 'contribuables') {
            if ($actor->id !== $user->id) {
                return response()->json([
                    'message' => __('Vous ne pouvez modifier que votre propre dossier.'),
                ], 403);
            }

            return $this->submitProfileChange($request, $user);
        }

        if ($actor->role !== 'responsable_commune') {
            return response()->json([
                'message' => __('Seul le responsable de la commune peut modifier directement un dossier.'),
            ], 403);
        }

        $validated = $this->validateProfile($request);

        if ($user->contribuable) {
            $user->contribuable->update($validated);
        } else {
            Contribuable::create([
                'user_id' => $user->id,
                ...$validated,
            ]);
        }

        return response()->json([
            'message' => __('Informations du contribuable mises à jour.'),
            'contribuable' => $user->load([
                'contribuable',
                'contribuable.contribuableType',
                'contribuable.fokontany',
                'contribuable.zone',
                'contribuable.marche',
            ]),
        ]);
    }

    /**
     * =========================================================
     * MODIFIER LE COMPTE UTILISATEUR
     * =========================================================
     */
    public function updateAccount(Request $request, $id)
    {
        $user = User::where('role', 'contribuables')
            ->findOrFail($id);

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
            ],

            'prenom' => [
                'nullable',
                'string',
                'max:255',
            ],

            'email' => [
                'required',
                'email',
                'max:255',
                Rule::unique('users', 'email')
                    ->ignore($user->id),
            ],

            'password' => [
                'nullable',
                'string',
                'min:8',
                'confirmed',
            ],
        ]);

        $user->nom =
            $validated['nom'];

        $user->prenom =
            $validated['prenom'] ?? null;

        $user->email =
            $validated['email'];

        if (! empty($validated['password'])) {
            $user->password =
                $validated['password'];
        }

        $user->save();

        return response()->json([
            'message' => __('Compte du contribuable mis à jour.'),

            'user' => $user->fresh(),
        ]);
    }

    /**
     * =========================================================
     * ACTIVER / DÉSACTIVER
     * =========================================================
     */
    public function toggleStatus($id)
    {
        $user = User::where('id', $id)
            ->where('role', 'contribuables')
            ->with('contribuable')
            ->first();

        if (! $user) {
            return response()->json([
                'message' => __('Compte contribuable introuvable.'),
            ], 404);
        }

        $user->is_active =
            ! $user->is_active;

        $user->save();

        return response()->json([
            'message' => $user->is_active
                ? __('Compte activé avec succès.')
                : __('Compte désactivé avec succès.'),

            'is_active' => (bool) $user->is_active,

            'user' => $user->load([
                'contribuable',
                'contribuable.contribuableType',
                'contribuable.fokontany',
                'contribuable.zone',
                'contribuable.marche',
            ]),
        ], 200);
    }

    /**
     * =========================================================
     * PROFIL DE L'UTILISATEUR CONNECTÉ
     * =========================================================
     */
    public function myProfile(Request $request)
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => __('Utilisateur non authentifié'),
            ], 401);
        }

        $user->load([
            'contribuable',
            'contribuable.contribuableType',
            'contribuable.fokontany',
            'contribuable.zone',
            'contribuable.marche',
        ]);

        return response()->json([
            'user' => $user,
            'contribuable' => $user->contribuable,
            'has_profile' => $user->contribuable !== null,
        ]);
    }

    /**
     * =========================================================
     * MODIFIER MON PROFIL
     * =========================================================
     */
    public function updateMyProfile(Request $request)
    {
        $user = $request->user();

        if (! $user) {
            return response()->json([
                'message' => __('Utilisateur non authentifié.'),
            ], 401);
        }

        if ($user->role !== 'contribuables') {
            return response()->json([
                'message' => __('Cet utilisateur n\'est pas un contribuable.'),
            ], 403);
        }

        if (! $user->contribuable) {
            return response()->json([
                'message' => __('Votre dossier doit être créé par le responsable de la commune avant toute demande de modification.'),
            ], 403);
        }

        $validated = $request->validate([

            'raison_sociale' => [
                'nullable',
                'string',
                'max:255',
            ],

            'cin' => [
                'nullable',
                'string',
                'max:50',
            ],

            'nif' => [
                'nullable',
                'string',
                'max:50',
            ],

            'stat' => [
                'nullable',
                'string',
                'max:50',
            ],

            'telephone' => [
                'nullable',
                'string',
                'max:30',
            ],

            'adresse' => [
                'nullable',
                'string',
                'max:255',
            ],

            'fokontany_id' => [
                'nullable',
                'integer',
                'exists:fokontany,id',
            ],

            /*
             * CORRECTION PRINCIPALE
             */
            'contribuables_type_id' => [
                'required',
                'integer',
                'exists:contribuables_types,id',
            ],

            'zone_id' => [
                'nullable',
                'integer',
                'exists:zones,id',
            ],

            'marche_id' => [
                'nullable',
                'integer',
                'exists:marches,id',
            ],

            'activite' => [
                'nullable',
                'string',
                'max:255',
            ],

            'emplacement' => [
                'nullable',
                'string',
                'max:255',
            ],

            'surface' => ['nullable', 'numeric', 'min:0'],
            'nombre_unites' => ['nullable', 'integer', 'min:0'],

            'date_inscription' => [
                'nullable',
                'date',
            ],

            'statut' => [
                'nullable',
                Rule::in([
                    'actif',
                    'inactif',
                    'suspendu',
                ]),
            ],
        ]);

        return $this->storeChangeRequest($user, $validated);
    }

    public function pendingChangeRequests(Request $request)
    {
        if ($request->user()->role !== 'responsable_commune') {
            return response()->json([
                'message' => __('Seul le responsable de la commune peut examiner les demandes.'),
            ], 403);
        }

        $requests = ContribuableChangeRequest::query()
            ->where('status', 'pending')
            ->with([
                'user:id,nom,prenom,email',
                'user.contribuable',
            ])
            ->orderBy('created_at')
            ->get();

        return response()->json([
            'requests' => $requests,
        ]);
    }

    public function approveChangeRequest(Request $request, $id)
    {
        if ($request->user()->role !== 'responsable_commune') {
            return response()->json([
                'message' => __('Seul le responsable de la commune peut approuver les demandes.'),
            ], 403);
        }

        $result = DB::transaction(function () use ($request, $id) {
            $changeRequest = ContribuableChangeRequest::query()
                ->whereKey($id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($changeRequest->status !== 'pending') {
                return null;
            }

            $user = User::whereKey($changeRequest->user_id)
                ->with('contribuable')
                ->firstOrFail();

            if (! $user->contribuable) {
                return null;
            }

            $profileChanges = [];
            $userChanges = [];

            foreach ($changeRequest->proposed_changes as $field => $value) {
                if (str_starts_with($field, 'user_')) {
                    $userChanges[substr($field, 5)] = $value;
                } else {
                    $profileChanges[$field] = $value;
                }
            }
            unset($profileChanges['reference']);

            if (isset($userChanges['email'])
                && User::where('email', $userChanges['email'])
                    ->where('id', '!=', $user->id)
                    ->exists()) {
                return null;
            }

            if ($userChanges !== []) {
                $user->update($userChanges);
            }

            if ($profileChanges !== []) {
                $user->contribuable->update($profileChanges);
            }

            $changeRequest->update([
                'status' => 'approved',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            return $changeRequest;
        });

        if (! $result) {
            return response()->json([
                'message' => __('Cette demande n’est plus en attente ou le dossier contribuable est introuvable.'),
            ], 409);
        }

        $result->user->notify(new ContribuableChangeNotification(
            'Modification approuvée',
            'Le responsable de la commune a approuvé votre demande de modification.',
            $result->id,
            'approved',
        ));

        return response()->json([
            'message' => __('La modification a été approuvée.'),
            'request' => $result->fresh()->load('user:id,nom,prenom,email'),
        ]);
    }

    public function rejectChangeRequest(Request $request, $id)
    {
        if ($request->user()->role !== 'responsable_commune') {
            return response()->json([
                'message' => __('Seul le responsable de la commune peut rejeter les demandes.'),
            ], 403);
        }

        $validated = $request->validate([
            'rejection_reason' => ['nullable', 'string', 'max:1000'],
        ]);
        $rejectionReason = $validated['rejection_reason'] ?? null;

        $changeRequest = ContribuableChangeRequest::query()->findOrFail($id);

        if ($changeRequest->status !== 'pending') {
            return response()->json([
                'message' => __('Cette demande n’est plus en attente.'),
            ], 409);
        }

        $changeRequest->update([
            'status' => 'rejected',
            'reviewed_by' => $request->user()->id,
            'reviewed_at' => now(),
            'rejection_reason' => $rejectionReason,
        ]);

        $changeRequest->user->notify(new ContribuableChangeNotification(
            'Modification refusée',
            $rejectionReason
                ? __('Votre demande de modification a été refusée : :reason', ['reason' => $rejectionReason])
                : 'Le responsable de la commune a refusé votre demande de modification.',
            $changeRequest->id,
            'rejected',
        ));

        return response()->json([
            'message' => __('La demande de modification a été rejetée.'),
        ]);
    }

    private function submitProfileChange(Request $request, User $user)
    {
        if (! $user->contribuable) {
            return response()->json([
                'message' => __('Votre dossier doit être créé par le responsable de la commune avant toute demande de modification.'),
            ], 403);
        }

        return $this->storeChangeRequest(
            $user,
            $this->validateProfile($request)
        );
    }

    private function storeChangeRequest(User $user, array $validated)
    {
        $hasPendingRequest = ContribuableChangeRequest::query()
            ->where('user_id', $user->id)
            ->where('status', 'pending')
            ->exists();

        if ($hasPendingRequest) {
            return response()->json([
                'message' => __('Vous avez déjà une demande de modification en attente.'),
            ], 409);
        }

        $changeRequest = ContribuableChangeRequest::create([
            'user_id' => $user->id,
            'proposed_changes' => $validated,
        ]);

        User::query()
            ->where('role', 'responsable_commune')
            ->get()
            ->each(fn (User $responsable) => $responsable->notify(
                new ContribuableChangeNotification(
                    'Nouvelle demande de modification',
                    'Un contribuable a soumis des informations à vérifier et approuver.',
                    $changeRequest->id,
                    'pending',
                )
            ));

        return response()->json([
            'message' => __('Votre demande a été envoyée au responsable de la commune pour approbation.'),
            'pending_approval' => true,
            'request' => $changeRequest,
            'contribuable' => $user->load('contribuable'),
        ], 202);
    }

    private function validateProfile(Request $request): array
    {
        return $request->validate([
            'raison_sociale' => ['nullable', 'string', 'max:255'],
            'cin' => ['nullable', 'string', 'max:50'],
            'nif' => ['nullable', 'string', 'max:50'],
            'stat' => ['nullable', 'string', 'max:50'],
            'telephone' => ['nullable', 'string', 'max:30'],
            'adresse' => ['nullable', 'string', 'max:255'],
            'fokontany_id' => ['nullable', 'integer', 'exists:fokontany,id'],
            'contribuables_type_id' => ['required', 'integer', 'exists:contribuables_types,id'],
            'zone_id' => ['nullable', 'integer', 'exists:zones,id'],
            'marche_id' => ['nullable', 'integer', 'exists:marches,id'],
            'activite' => ['nullable', 'string', 'max:255'],
            'emplacement' => ['nullable', 'string', 'max:255'],
            'surface' => ['nullable', 'numeric', 'min:0'],
            'nombre_unites' => ['nullable', 'integer', 'min:0'],
            'date_inscription' => ['nullable', 'date'],
            'statut' => ['nullable', Rule::in(['actif', 'inactif', 'suspendu'])],
        ]);
    }
}
