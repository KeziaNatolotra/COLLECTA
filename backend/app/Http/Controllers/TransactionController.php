<?php

namespace App\Http\Controllers;

use App\Models\Transaction;
use App\Support\ApiPagination;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class TransactionController extends Controller
{
    public function index(Request $request)
    {
        $query = Transaction::query()
            ->with([
                'paiement:id,obligation_id,montant,moyen,statut',
                'paiement.obligation:id,contribuable_id,taxe_id',
                'paiement.obligation.contribuable:id,nom,prenom',
                'paiement.obligation.taxe:id,libelle',
            ]);

        if ($request->user()->role === 'contribuables') {
            $query->whereHas(
                'paiement.obligation',
                fn (Builder $obligations) => $obligations
                    ->where('contribuable_id', $request->user()->id)
            );
        }

        return response()->json(ApiPagination::forRequest(
            $query->orderByDesc('created_at')->orderByDesc('id'),
            $request
        ));
    }
}
