<?php

namespace App\Http\Controllers;

use App\Models\Fokontany;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FokontanyController extends Controller
{
    /**
     * Liste des fokontany.
     */
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            ApiPagination::forRequest(Fokontany::query()->orderBy('nom')->orderBy('id'), $request)
        );
    }

    /**
     * Afficher un fokontany.
     */
    public function show(int $id): JsonResponse
    {
        $fokontany = Fokontany::find($id);

        if (! $fokontany) {
            return response()->json([
                'success' => false,
                'message' => __('Fokontany introuvable.'),
            ], 404);
        }

        return response()->json([
            'success' => true,
            'fokontany' => $fokontany,
        ]);
    }

    /**
     * Créer un fokontany.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:fokontany,nom',
            ],
        ]);

        $fokontany = Fokontany::create($validated);

        return response()->json([
            'success' => true,
            'message' => __('Fokontany créé avec succès.'),
            'fokontany' => $fokontany,
        ], 201);
    }

    /**
     * Modifier un fokontany.
     */
    public function update(
        Request $request,
        int $id
    ): JsonResponse {
        $fokontany = Fokontany::find($id);

        if (! $fokontany) {
            return response()->json([
                'success' => false,
                'message' => __('Fokontany introuvable.'),
            ], 404);
        }

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:fokontany,nom,'.$fokontany->id,
            ],
        ]);

        $fokontany->update($validated);

        return response()->json([
            'success' => true,
            'message' => __('Fokontany modifié avec succès.'),
            'fokontany' => $fokontany->fresh(),
        ]);
    }

    /**
     * Supprimer un fokontany.
     */
    public function destroy(int $id): JsonResponse
    {
        $fokontany = Fokontany::find($id);

        if (! $fokontany) {
            return response()->json([
                'success' => false,
                'message' => __('Fokontany introuvable.'),
            ], 404);
        }

        if ($fokontany->contribuables()->exists()) {
            return response()->json([
                'success' => false,
                'message' => __('Impossible de supprimer ce fokontany car il est utilisé par un ou plusieurs contribuables.'),
            ], 409);
        }

        $fokontany->delete();

        return response()->json([
            'success' => true,
            'message' => __('Fokontany supprimé avec succès.'),
        ]);
    }
}
