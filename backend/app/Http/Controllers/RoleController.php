<?php

namespace App\Http\Controllers;

use App\Models\Permission;
use App\Models\Role;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class RoleController extends Controller
{
    /**
     * Afficher la liste des rôles.
     */
    public function index(Request $request): JsonResponse
    {
        $roles = ApiPagination::forRequest(
            Role::withCount('permissions')->orderBy('nom')->orderBy('id'),
            $request
        );

        return response()->json([
            'roles' => ApiPagination::items($roles),
            'pagination' => ApiPagination::metadata($roles),
        ]);
    }

    /**
     * Afficher un rôle.
     */
    public function show(Role $role): JsonResponse
    {
        $role->load('permissions');

        return response()->json([
            'role' => $role,
        ]);
    }

    /**
     * Créer un rôle.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:roles,nom',
            ],
            'description' => [
                'nullable',
                'string',
            ],
            'is_active' => [
                'required',
                'boolean',
            ],
        ]);

        $role = Role::create($validated);

        return response()->json([
            'message' => __('Rôle créé avec succès.'),
            'role' => $role,
        ], 201);
    }

    /**
     * Modifier un rôle.
     */
    public function update(
        Request $request,
        Role $role
    ): JsonResponse {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                Rule::unique('roles', 'nom')
                    ->ignore($role->id),
            ],
            'description' => [
                'nullable',
                'string',
            ],
            'is_active' => [
                'required',
                'boolean',
            ],
        ]);

        $role->update($validated);

        return response()->json([
            'message' => __('Rôle modifié avec succès.'),
            'role' => $role->fresh(),
        ]);
    }

    /**
     * Activer ou désactiver un rôle.
     */
    public function toggleStatus(Role $role): JsonResponse
    {
        // Empêche la désactivation du rôle administrateur.
        if ($role->nom === 'administrateur') {
            return response()->json([
                'message' => __('Le rôle administrateur ne peut pas être désactivé.'),
            ], 403);
        }

        $role->update([
            'is_active' => ! $role->is_active,
        ]);

        return response()->json([
            'message' => $role->is_active
                ? __('Rôle activé avec succès.')
                : __('Rôle désactivé avec succès.'),
            'role' => $role->fresh(),
        ]);
    }

    /**
     * Supprimer un rôle.
     */
    public function destroy(Role $role): JsonResponse
    {
        // Empêche la suppression du rôle administrateur.
        if ($role->nom === 'administrateur') {
            return response()->json([
                'message' => __('Le rôle administrateur ne peut pas être supprimé.'),
            ], 403);
        }

        $role->delete();

        return response()->json([
            'message' => __('Rôle supprimé avec succès.'),
        ]);
    }

    /**
     * Afficher toutes les permissions
     * et les permissions attribuées au rôle.
     */
    public function permissions(Role $role): JsonResponse
    {
        $permissions = Permission::where('is_active', true)
            ->orderBy('nom')
            ->get([
                'id',
                'nom',
                'description',
                'is_active',
            ]);

        $assignedPermissionIds = $role
            ->permissions()
            ->pluck('permissions.id')
            ->toArray();

        return response()->json([
            'role' => [
                'id' => $role->id,
                'nom' => $role->nom,
                'description' => $role->description,
                'is_active' => $role->is_active,
            ],

            'permissions' => $permissions,

            'assigned_permission_ids' => $assignedPermissionIds,
        ]);
    }

    /**
     * Synchroniser les permissions d'un rôle.
     */
    public function syncPermissions(
        Request $request,
        Role $role
    ): JsonResponse {
        $validated = $request->validate([
            'permission_ids' => [
                'required',
                'array',
            ],

            'permission_ids.*' => [
                'integer',
                'exists:permissions,id',
            ],
        ]);

        if ($role->nom === 'administrateur') {
            $requiredPermissionIds = Permission::query()
                ->whereIn('nom', ['permissions.view', 'permissions.manage'])
                ->pluck('id')
                ->all();

            if (array_diff($requiredPermissionIds, $validated['permission_ids'])) {
                return response()->json([
                    'message' => __('Les permissions système de l’administrateur ne peuvent pas être retirées.'),
                ], 422);
            }
        }

        $role->permissions()->sync(
            $validated['permission_ids']
        );

        $role->load('permissions');

        return response()->json([
            'message' => __('Les permissions du rôle ont été enregistrées avec succès.'),

            'role' => [
                'id' => $role->id,
                'nom' => $role->nom,
            ],

            'permissions' => $role->permissions,
        ]);
    }
}
