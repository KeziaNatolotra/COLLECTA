<?php

namespace App\Http\Controllers;

use App\Models\Emplacement;
use App\Models\Zone;
use App\Support\ApiPagination;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ZoneController extends Controller
{
    /**
     * Liste des zones.
     */
    public function index(Request $request): JsonResponse
    {
        return response()->json(
            ApiPagination::forRequest(Zone::query()->orderBy('nom')->orderBy('id'), $request)
        );
    }

    /**
     * Afficher une zone.
     */
    public function show(int $id): JsonResponse
    {
        $zone = Zone::find($id);

        if (! $zone) {
            return response()->json([
                'success' => false,
                'message' => __('Zone introuvable.'),
            ], 404);
        }

        return response()->json([
            'success' => true,
            'zone' => $zone,
        ]);
    }

    /**
     * Créer une zone.
     */
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:zones,nom',
            ],
        ]);

        $zone = Zone::create($validated);

        return response()->json([
            'success' => true,
            'message' => __('Zone créée avec succès.'),
            'zone' => $zone,
        ], 201);
    }

    /**
     * Modifier une zone.
     */
    public function update(
        Request $request,
        int $id
    ): JsonResponse {
        $zone = Zone::find($id);

        if (! $zone) {
            return response()->json([
                'success' => false,
                'message' => __('Zone introuvable.'),
            ], 404);
        }

        $validated = $request->validate([
            'nom' => [
                'required',
                'string',
                'max:255',
                'unique:zones,nom,'.$zone->id,
            ],
        ]);

        $zone->update($validated);

        return response()->json([
            'success' => true,
            'message' => __('Zone modifiée avec succès.'),
            'zone' => $zone->fresh(),
        ]);
    }

    /**
     * Supprimer une zone.
     */
    public function destroy(int $id): JsonResponse
    {
        $zone = Zone::find($id);

        if (! $zone) {
            return response()->json([
                'success' => false,
                'message' => __('Zone introuvable.'),
            ], 404);
        }

        if ($zone->contribuables()->exists() || Emplacement::query()->where('zone_id', $zone->id)->exists()) {
            return response()->json([
                'success' => false,
                'message' => __('Impossible de supprimer cette zone car elle est utilisée par un ou plusieurs contribuables.'),
            ], 409);
        }

        $zone->delete();

        return response()->json([
            'success' => true,
            'message' => __('Zone supprimée avec succès.'),
        ]);
    }
}
