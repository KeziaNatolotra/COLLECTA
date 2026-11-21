<?php

namespace App\Http\Controllers;

use App\Models\Recu;
use App\Support\ApiPagination;
use Illuminate\Http\Request;

class RecuController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            ApiPagination::forRequest(Recu::with('paiement.obligation.contribuable', 'paiement.obligation.taxe')
                ->orderByDesc('date_emission'), $request)
        );
    }

    public function show(Recu $recu)
    {
        return response()->json(
            $recu->load('paiement.obligation.contribuable', 'paiement.obligation.taxe')
        );
    }

    /**
     * Vérification d'un reçu par son numéro (scan QR par un contrôleur).
     */
    public function verifier(string $numeroRecu)
    {
        $recu = Recu::with('paiement.obligation.contribuable', 'paiement.obligation.taxe')
            ->where('numero_recu', $numeroRecu)
            ->first();

        if (! $recu) {
            return response()->json(['valide' => false, 'message' => __('Reçu inconnu.')], 404);
        }

        if ($recu->statut === 'annule') {
            return response()->json([
                'valide' => false,
                'message' => __('Ce reçu a été annulé.'),
                'recu' => $recu,
            ], 200);
        }

        return response()->json(['valide' => true, 'recu' => $recu]);
    }
}
