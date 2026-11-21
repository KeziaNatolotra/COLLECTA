<?php

namespace App\Http\Controllers;

use App\Models\Commune;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommuneController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json([
            'commune' => Commune::query()->find(Commune::SINGLETON_ID),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
        ]);

        if (Commune::query()->exists()) {
            return response()->json([
                'message' => __('La commune est déjà enregistrée.'),
            ], 409);
        }

        $commune = new Commune($validated);
        $commune->id = Commune::SINGLETON_ID;

        try {
            $commune->save();
        } catch (UniqueConstraintViolationException) {
            return response()->json([
                'message' => __('La commune est déjà enregistrée.'),
            ], 409);
        }

        return response()->json([
            'commune' => $commune,
        ], 201);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'nom' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:5000'],
        ]);

        $commune = Commune::query()->findOrFail(Commune::SINGLETON_ID);
        $commune->update($validated);

        return response()->json([
            'commune' => $commune->fresh(),
        ]);
    }
}
