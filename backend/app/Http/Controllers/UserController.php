<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Models\User;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Afficher la liste des utilisateurs.
     */
    public function index(Request $request): JsonResponse
    {
        $users = ApiPagination::forRequest(User::query()
            ->with('contribuable:id,user_id,reference')
            ->select([
                'id',
                'nom',
                'prenom',
                'email',
                'role',
                'reference',
                'is_active',
                'created_at',
            ])
            ->orderBy('nom')
            ->orderBy('prenom')
            ->orderBy('id'), $request);

        return response()->json([
            'users' => ApiPagination::items($users),
            'pagination' => ApiPagination::metadata($users),
        ]);
    }

    /**
     * Ajouter un nouvel utilisateur.
     */
    public function store(StoreUserRequest $request): JsonResponse
    {
        $user = User::create($request->validated());

        return response()->json([
            'message' => __('Utilisateur créé avec succès.'),
            'user' => $user,
        ], 201);
    }

    /**
     * Modifier un utilisateur.
     */
    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        $data = $request->validated();

        // Si aucun nouveau mot de passe n'est fourni,
        // on conserve l'ancien.
        if (empty($data['password'])) {
            unset($data['password']);
        }

        $user->update($data);

        return response()->json([
            'message' => __('Utilisateur modifié avec succès.'),
            'user' => $user->fresh(),
        ]);
    }

    public function toggleStatus(User $user): JsonResponse
    {
        // Empêcher un administrateur de désactiver son propre compte.
        if (auth()->id() === $user->id) {
            return response()->json([
                'message' => __('Vous ne pouvez pas désactiver votre propre compte.'),
            ], 403);
        }

        $user->update([
            'is_active' => ! $user->is_active,
        ]);

        return response()->json([
            'message' => $user->is_active
                ? __('Utilisateur activé avec succès.')
                : __('Utilisateur désactivé avec succès.'),
            'user' => $user->fresh(),
        ]);
    }

    /**
     * Afficher un utilisateur.
     */
    public function show(User $user): JsonResponse
    {
        $user->loadMissing('contribuable:id,user_id,reference');

        return response()->json([
            'user' => $user,
        ]);
    }

    /**
     * Afficher les permissions d'un utilisateur.
     */
    public function permissions(User $user): JsonResponse
    {
        $permissions = \DB::table('role_permissions')
            ->join(
                'permissions',
                'permissions.id',
                '=',
                'role_permissions.permission_id'
            )
            ->join(
                'roles',
                'roles.id',
                '=',
                'role_permissions.role_id'
            )
            ->where('roles.nom', $user->role)
            ->select([
                'permissions.id',
                'permissions.nom',
                'permissions.description',
                'permissions.is_active',
            ])
            ->orderBy('permissions.nom')
            ->get();

        return response()->json([
            'permissions' => $permissions,
        ]);
    }

    public function contribuable()
    {
        return $this->hasOne(Contribuable::class, 'user_id');
    }
}
