<?php

namespace App\Http\Controllers;

use App\Models\Emplacement;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmplacementController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            ApiPagination::forRequest(Emplacement::query()
                ->with(['zone:id,nom', 'marche:id,nom'])
                ->orderBy('libelle')
                ->orderBy('id'), $request)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:50', 'unique:emplacements,code'],
            'libelle' => ['required', 'string', 'max:150'],
            'type' => ['required', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'zone_id' => ['required', 'integer', 'exists:zones,id'],
            'marche_id' => ['nullable', 'integer', 'exists:marches,id'],
        ]);

        $emplacement = Emplacement::query()->create($validated);

        return response()->json([
            'emplacement' => $emplacement->load(['zone:id,nom', 'marche:id,nom']),
        ], 201);
    }

    public function show(Emplacement $emplacement)
    {
        return response()->json([
            'emplacement' => $emplacement->load(['zone:id,nom', 'marche:id,nom']),
        ]);
    }

    public function update(Request $request, Emplacement $emplacement)
    {
        $validated = $request->validate([
            'code' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('emplacements', 'code')->ignore($emplacement->id)],
            'libelle' => ['sometimes', 'required', 'string', 'max:150'],
            'type' => ['sometimes', 'required', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'zone_id' => ['sometimes', 'required', 'integer', 'exists:zones,id'],
            'marche_id' => ['nullable', 'integer', 'exists:marches,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $emplacement->update($validated);

        return response()->json([
            'emplacement' => $emplacement->fresh()->load(['zone:id,nom', 'marche:id,nom']),
        ]);
    }

    public function deactivate(Emplacement $emplacement)
    {
        $emplacement->update(['is_active' => false]);

        return response()->json(['emplacement' => $emplacement->fresh()]);
    }
}
