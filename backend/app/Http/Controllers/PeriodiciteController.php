<?php

namespace App\Http\Controllers;

use App\Models\Periodicite;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PeriodiciteController extends Controller
{
    private const FREQUENCIES = [
        'journaliere',
        'hebdomadaire',
        'mensuelle',
        'trimestrielle',
        'semestrielle',
        'annuelle',
        'ponctuelle',
        'personnalisee',
    ];

    public function index(Request $request)
    {
        $query = Periodicite::query();

        if ($request->boolean('active_only')) {
            $query->where('is_active', true);
        }

        return response()->json(
            ApiPagination::forRequest($query->orderBy('libelle')->orderBy('id'), $request)
        );
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'code' => 'required|string|max:50|unique:periodicites,code',
            'libelle' => 'required|string|max:100',
            'frequence' => ['required', Rule::in(self::FREQUENCIES)],
            'jour_echeance' => 'nullable|integer|between:1,31',
            'mois_echeance' => 'nullable|integer|between:1,12',
            'delai_echeance_jours' => 'sometimes|integer|min:0|max:3650',
            'date_debut' => 'nullable|date',
            'date_fin' => 'nullable|date|after_or_equal:date_debut',
            'regles_echeance' => 'nullable|json',
            'description' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $periodicite = Periodicite::create($validated + ['is_active' => true]);

        return response()->json($periodicite, 201);
    }

    public function show(Periodicite $periodicite)
    {
        return response()->json($periodicite);
    }

    public function update(Request $request, Periodicite $periodicite)
    {
        $validated = $request->validate([
            'code' => ['sometimes', 'required', 'string', 'max:50', Rule::unique('periodicites', 'code')->ignore($periodicite->id)],
            'libelle' => 'sometimes|required|string|max:100',
            'frequence' => ['sometimes', 'required', Rule::in(self::FREQUENCIES)],
            'jour_echeance' => 'nullable|integer|between:1,31',
            'mois_echeance' => 'nullable|integer|between:1,12',
            'delai_echeance_jours' => 'sometimes|integer|min:0|max:3650',
            'date_debut' => 'nullable|date',
            'date_fin' => 'nullable|date|after_or_equal:date_debut',
            'regles_echeance' => 'nullable|json',
            'description' => 'nullable|string',
            'is_active' => 'sometimes|boolean',
        ]);

        $periodicite->update($validated);

        return response()->json($periodicite);
    }

    public function activate(Periodicite $periodicite)
    {
        $periodicite->update(['is_active' => true]);

        return response()->json($periodicite);
    }

    public function deactivate(Periodicite $periodicite)
    {
        $periodicite->update(['is_active' => false]);

        return response()->json($periodicite);
    }
}
