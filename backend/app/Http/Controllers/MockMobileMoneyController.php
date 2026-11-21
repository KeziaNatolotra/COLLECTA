<?php

namespace App\Http\Controllers;

use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\Transaction;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MockMobileMoneyController extends Controller
{
    public function callback(Request $request, string $referenceExterne)
    {
        $validated = $request->validate([
            'pin' => ['required', 'string', 'regex:/^\d{4}$/'],
        ]);
        $resultat = $validated['pin'] === '0000' ? 'echec' : 'succes';

        $result = DB::transaction(function () use ($request, $referenceExterne, $resultat): array {
            $transaction = Transaction::query()
                ->where('reference_externe', $referenceExterne)
                ->lockForUpdate()
                ->firstOrFail();
            $paiement = Paiement::query()
                ->lockForUpdate()
                ->findOrFail($transaction->paiement_id);
            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($paiement->obligation_id);

            abort_unless(
                $request->user()->role !== 'contribuables'
                    || $obligation->contribuable_id === $request->user()->id,
                404
            );

            if ($transaction->statut !== 'pending' || $transaction->callback_recu_at !== null) {
                abort(409, __('Ce paiement a déjà été traité.'));
            }

            if ($resultat === 'succes') {
                $resteAPayer = (float) $obligation->reste_a_payer;

                if ((float) $paiement->montant > $resteAPayer) {
                    throw ValidationException::withMessages([
                        'montant' => __('Le paiement dépasse le reste à payer sur cette obligation.'),
                    ]);
                }

                $nouveauMontantPaye = (float) $obligation->montant_paye + (float) $paiement->montant;
                $obligation->update([
                    'montant_paye' => $nouveauMontantPaye,
                ]);
                $obligation->refresh()->updateFinancialStatus();

                $paiement->recu()->create([
                    'montant' => $paiement->montant,
                    'date_emission' => now(),
                    'statut' => 'valide',
                ]);
            }

            $transaction->update([
                'statut' => $resultat,
                'callback_recu_at' => now(),
                'callback_payload' => ['resultat' => $resultat],
            ]);
            $paiement->update(['statut' => $resultat]);

            return [
                'transaction' => $transaction->fresh(),
                'paiement' => $paiement->fresh()->load('obligation.taxe', 'recu', 'transaction'),
                'resultat' => $resultat,
            ];
        });

        $statuses = [
            'succes' => 'success',
            'echec' => 'failed',
        ];
        $messages = [
            'succes' => 'Paiement effectué avec succès.',
            'echec' => 'Le paiement a échoué. Le montant n’a pas été débité.',
        ];

        return response()->json([
            'status' => $statuses[$result['resultat']],
            'reference' => $result['transaction']->reference_externe,
            'montant' => $result['paiement']->montant,
            'operateur' => $result['transaction']->operateur,
            'numero_telephone' => $result['transaction']->numero_telephone,
            'date' => $result['transaction']->callback_recu_at,
            'message' => __($messages[$result['resultat']]),
            'paiement' => $result['paiement'],
            'recu' => $result['paiement']->recu,
        ]);
    }

    public function cancel(Request $request, string $referenceExterne)
    {
        $result = DB::transaction(function () use ($request, $referenceExterne): array {
            $transaction = Transaction::query()
                ->where('reference_externe', $referenceExterne)
                ->lockForUpdate()
                ->firstOrFail();
            $paiement = Paiement::query()
                ->lockForUpdate()
                ->findOrFail($transaction->paiement_id);
            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($paiement->obligation_id);

            abort_unless(
                $request->user()->role !== 'contribuables'
                    || $obligation->contribuable_id === $request->user()->id,
                404
            );

            if ($transaction->statut !== 'pending') {
                abort(409, __('Ce paiement ne peut plus être annulé.'));
            }

            $transaction->update([
                'statut' => 'annule',
                'callback_payload' => ['action' => 'annulation'],
            ]);
            $paiement->update(['statut' => 'annule']);

            return [
                'transaction' => $transaction->fresh(),
                'paiement' => $paiement->fresh()->load('obligation.taxe', 'recu', 'transaction'),
            ];
        });

        return response()->json([
            'status' => 'cancelled',
            'reference' => $result['transaction']->reference_externe,
            'montant' => $result['paiement']->montant,
            'operateur' => $result['transaction']->operateur,
            'numero_telephone' => $result['transaction']->numero_telephone,
            'date' => $result['transaction']->updated_at,
            'message' => __('Le paiement a été annulé. Aucun montant n’a été débité.'),
            'paiement' => $result['paiement'],
            'recu' => null,
        ]);
    }
}
