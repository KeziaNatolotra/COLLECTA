<?php

namespace App\Http\Controllers;

use App\Models\Permission;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PermissionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            ApiPagination::forRequest(
                Permission::query()->orderBy('nom')->orderBy('id')->select(['id', 'nom', 'description', 'is_active']),
                $request
            )
        );
    }

    public function show(Permission $permission): JsonResponse
    {
        return response()->json([
            'permission' => $permission->only(['id', 'nom', 'description', 'is_active']),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/',
                'unique:permissions,nom',
            ],
            'description' => ['nullable', 'string', 'max:10000'],
            'is_active' => ['sometimes', 'boolean'],
        ], [
            'nom.required' => __('Le code de la permission est obligatoire.'),
            'nom.string' => __('Le code de la permission doit être un texte.'),
            'nom.max' => __('Le code de la permission ne peut pas dépasser 255 caractères.'),
            'nom.regex' => __('Le code doit suivre le format domaine.action (ex. taxes.view).'),
            'nom.unique' => __('Ce code de permission existe déjà.'),
            'description.string' => __('La description doit être un texte.'),
            'description.max' => __('La description ne peut pas dépasser 10 000 caractères.'),
            'is_active.boolean' => __('Le statut de la permission est invalide.'),
        ]);

        $permission = Permission::create([
            ...$validated,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => __('Permission créée avec succès.'),
            'permission' => $permission,
        ], 201);
    }

    public function update(Request $request, Permission $permission): JsonResponse
    {
        $validated = $request->validate([
            'description' => ['nullable', 'string', 'max:10000'],
            'is_active' => ['required', 'boolean'],
        ], [
            'description.string' => __('La description doit être un texte.'),
            'description.max' => __('La description ne peut pas dépasser 10 000 caractères.'),
            'is_active.required' => __('Le statut de la permission est obligatoire.'),
            'is_active.boolean' => __('Le statut de la permission est invalide.'),
        ]);

        if (
            in_array($permission->nom, ['permissions.manage', 'permissions.view'], true)
            && ! $validated['is_active']
        ) {
            return response()->json([
                'message' => __('Cette permission système ne peut pas être désactivée.'),
            ], 422);
        }

        $permission->update($validated);

        return response()->json([
            'message' => __('Permission modifiée avec succès.'),
            'permission' => $permission->fresh(),
        ]);
    }
}
