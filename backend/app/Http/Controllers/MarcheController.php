<?php

namespace App\Http\Controllers;

use App\Models\Emplacement;
use App\Models\Marche;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MarcheController extends Controller
{
    /**
     * Liste des marchés.
     */
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            ApiPagination::forRequest(Marche::query()->orderBy('nom')->orderBy('id'), $request)
        );
    }

    /**
     * Afficher un marché.
     */
    public function show(int $id): JsonResponse
    {
        $marche = Marche::find($id);

        if (! $marche) {
            return response()->json([
                'success' => false,
                'message' => __('Marché introuvable.'),
            ], 404);
        }

        return response()->json([
            'success' => true,
            'marche' => $marche,
        ]);
    }

    /**
     * Créer un marché.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:marches,nom',
            ],
        ]);

        $marche = Marche::create($validated);

        return response()->json([
            'success' => true,
            'message' => __('Marché créé avec succès.'),
            'marche' => $marche,
        ], 201);
    }

    /**
     * Modifier un marché.
     */
    public function update(
        Request $request,
        int $id
    ): JsonResponse {
        $marche = Marche::find($id);

        if (! $marche) {
            return response()->json([
                'success' => false,
                'message' => __('Marché introuvable.'),
            ], 404);
        }

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:marches,nom,'.$marche->id,
            ],
        ]);

        $marche->update($validated);

        return response()->json([
            'success' => true,
            'message' => __('Marché modifié avec succès.'),
            'marche' => $marche->fresh(),
        ]);
    }

    /**
     * Supprimer un marché.
     */
    public function destroy(int $id): JsonResponse
    {
        $marche = Marche::find($id);

        if (! $marche) {
            return response()->json([
                'success' => false,
                'message' => __('Marché introuvable.'),
            ], 404);
        }

        if ($marche->contribuables()->exists() || Emplacement::query()->where('marche_id', $marche->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => __('Impossible de supprimer ce marché car il est utilisé par un ou plusieurs contribuables.'),
            ], 409);
        }

        $marche->delete();

        return response()->json([
            'success' => true,
            'message' => __('Marché supprimé avec succès.'),
        ]);
    }
}
