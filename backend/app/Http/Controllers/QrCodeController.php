<?php

namespace App\Http\Controllers;

use App\Models\Contribuable;
use App\Models\Obligation;
use App\Models\QrCode;
use App\Support\ApiPagination;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QrCodeController extends Controller
{
    public function index(Request $request)
    {
        $query = QrCode::with('contribuable');

        if ($request->filled('contribuable_id')) {
            $query->where('contribuable_id', $request->contribuable_id);
        }

        if ($request->user()->role === 'contribuables') {
            $query->whereHas(
                'contribuable',
                fn ($contribuableQuery) => $contribuableQuery->where(
                    'user_id',
                    $request->user()->id
                )
            );
        }

        return response()->json(
            ApiPagination::forRequest($query->orderByDesc('created_at'), $request)
        );
    }

    /**
     * Génère un nouveau QR code pour un contribuable.
     * Désactive automatiquement l'ancien s'il en existait un actif.
     */
    public function store(Request $request)
    {
        abort_unless(in_array($request->user()->role, [
            'responsable_commune',
            'responsable_financière',
        ], true), 403);

        $validated = $request->validate([
            'contribuable_id' => 'required|exists:contribuables,id',
        ]);

        $qrCode = DB::transaction(function () use ($validated): QrCode {
            $contribuable = Contribuable::query()
                ->lockForUpdate()
                ->findOrFail($validated['contribuable_id']);

            $contribuable->qrCodes()
                ->where('is_active', true)
                ->update([
                    'is_active' => false,
                    'desactive_at' => now(),
                ]);

            return QrCode::createFor($contribuable);
        });

        return response()->json($qrCode->load('contribuable'), 201);
    }

    public function deactivate(QrCode $qrCode)
    {
        $qrCode->update([
            'is_active' => false,
            'desactive_at' => now(),
        ]);

        return response()->json($qrCode);
    }

    /**
     * "Scan" du QR code — renvoie la situation du contribuable.
     * Ne renvoie aucune donnée si le code est invalide ou désactivé.
     */
    public function verifier(Request $request, string $code)
    {
        $qrCode = QrCode::query()
            ->where('code', $code)
            ->first();

        if (! $qrCode) {
            return response()->json(['valide' => false, 'message' => __('QR code inconnu.')], 404);
        }

        if (! $qrCode->is_active) {
            return response()->json([
                'valide' => false,
                'message' => __('Ce QR code a été désactivé.'),
            ], 200);
        }

        $contribuable = $qrCode->contribuable()
            ->with([
                'user:id,nom,prenom',
                'user.obligations' => fn ($query) => $query
                    ->with('taxe:id,libelle')
                    ->select([
                        'id',
                        'contribuable_id',
                        'taxe_id',
                        'periode_debut',
                        'periode_fin',
                        'date_echeance',
                        'montant_du',
                        'montant_paye',
                        'montant_exonere',
                        'statut',
                    ])
                    ->orderBy('date_echeance'),
                'contribuableType:id,nom',
                'zone:id,nom',
                'fokontany:id,nom',
                'marche:id,nom',
            ])
            ->firstOrFail();

        if (
            $request->user()->role === 'agent_collecteur'
            && ! $request->user()->agent?->zonesAssignees()
                ->whereKey($contribuable->zone_id)
                ->exists()
        ) {
            abort(404);
        }

        return response()->json([
            'valide' => true,
            'contribuable' => [
                'nom' => $contribuable->user?->nom,
                'prenom' => $contribuable->user?->prenom,
                'reference' => $contribuable->reference,
                'id' => $contribuable->user_id,
                'activite' => $contribuable->activite,
                'raison_sociale' => $contribuable->raison_sociale,
                'type' => $contribuable->contribuableType?->nom,
                'zone' => $contribuable->zone?->nom,
                'fokontany' => $contribuable->fokontany?->nom,
                'marche' => $contribuable->marche?->nom,
                'emplacement' => $contribuable->emplacement,
            ],
            'taxes' => ($contribuable->user?->obligations ?? collect())
                ->map(fn (Obligation $obligation): array => [
                    'id' => $obligation->id,
                    'libelle' => $obligation->taxe?->libelle,
                    'periode_debut' => $obligation->periode_debut?->toDateString(),
                    'periode_fin' => $obligation->periode_fin?->toDateString(),
                    'montant_du' => $obligation->montant_du,
                    'montant_paye' => $obligation->montant_paye,
                    'montant_exonere' => $obligation->montant_exonere,
                    'reste_a_payer' => $obligation->reste_a_payer,
                    'statut' => $obligation->statut,
                    'date_echeance' => $obligation->date_echeance?->toDateString(),
                ])
                ->values(),
        ]);
    }
}
