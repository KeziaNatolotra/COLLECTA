<?php

namespace App\Http\Controllers;

use App\Models\ContribuableType;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ContribuableTypeController extends Controller
{
    /**
     * Liste des types de contribuables.
     */
    public function index(Request $request): JsonResponse
    {
        $query = ContribuableType::query()
            ->orderBy('nom')
            ->orderBy('id');
        $types = ApiPagination::forRequest($query, $request);

        return response()->json([
            'success' => true,
            'contribuables_types' => ApiPagination::items($types),
            'pagination' => ApiPagination::metadata($types),
        ]);
    }

    /**
     * Afficher un type.
     */
    public function show(int $id): JsonResponse
    {
        $type = ContribuableType::find($id);

        if (! $type) {
            return response()->json([
                'success' => false,
                'message' => __('Type de contribuable introuvable.'),
            ], 404);
        }

        return response()->json([
            'success' => true,
            'contribuable_type' => $type,
        ]);
    }

    /**
     * Créer un type.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:contribuables_types,nom',
            ],

            'description' => [
                'nullable',
                'string',
            ],
        ]);

        $validated['description'] = $validated['description'] ?? '';

        $type = ContribuableType::create([
            ...$validated,
            'created_by' => $request->user()->id,
        ]);

        return response()->json([
            'success' => true,
            'message' => __('Type de contribuable créé avec succès.'),
            'contribuables_type' => $type,
        ], 201);
    }

    /**
     * Modifier un type.
     */
    public function update(
        Request $request,
        int $id
    ): JsonResponse {
        $type = ContribuableType::find($id);

        if (! $type) {
            return response()->json([
                'success' => false,
                'message' => __('Type de contribuable introuvable.'),
            ], 404);
        }

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                Rule::unique(
                    'contribuables_types',
                    'nom'
                )->ignore($type->id),
            ],

            'description' => [
                'nullable',
                'string',
            ],
        ]);

        $type->update($validated);

        return response()->json([
            'success' => true,
            'message' => __('Type de contribuable modifié avec succès.'),
            'contribuables_type' => $type->fresh(),
        ]);
    }

    /**
     * Supprimer un type.
     */
    public function destroy(int $id): JsonResponse
    {
        $type = ContribuableType::find($id);

        if (! $type) {
            return response()->json([
                'success' => false,
                'message' => __('Type de contribuable introuvable.'),
            ], 404);
        }

        if ($type->contribuables()->exists()) {
            return response()->json([
                'success' => false,
                'message' => __('Impossible de supprimer ce type car il est utilisé par un ou plusieurs contribuables.'),
            ], 409);
        }

        $type->delete();

        return response()->json([
            'success' => true,
            'message' => __('Type de contribuable supprimé avec succès.'),
        ]);
    }
}
