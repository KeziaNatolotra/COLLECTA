<?php

namespace App\Http\Controllers;

use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\QrCode;
use App\Models\Transaction;
use App\Models\User;
use App\Notifications\CashPaymentNotification;
use App\Support\ApiPagination;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;

class PaiementController extends Controller
{
    private const CASH_TRANSFER_TIMEZONE = 'Indian/Antananarivo';

    public function index(Request $request)
    {
        $query = Paiement::with([
            'obligation.contribuable.contribuable',
            'obligation.taxe',
            'transaction',
            'initiateur',
            'recu',
        ]);

        if ($request->user()->role === 'contribuables') {
            $query->whereHas('obligation', fn ($obligations) => $obligations
                ->where('contribuable_id', $request->user()->id));
        } elseif ($request->user()->role === 'agent_collecteur') {
            $query->where('initiateur_id', $request->user()->id);
        }

        if ($request->filled('obligation_id')) {
            $query->where('obligation_id', $request->obligation_id);
        }

        return response()->json(
            ApiPagination::forRequest($query->orderByDesc('created_at'), $request)
        );
    }

    public function store(Request $request)
    {
        $numeroTelephone = $request->input('numero_telephone');
        if (is_string($numeroTelephone)) {
            $request->merge([
                'numero_telephone' => preg_replace(
                    '/[\s.-]+/',
                    '',
                    $numeroTelephone
                ),
            ]);
        }

        $validated = $request->validate([
            'obligation_id' => 'required|exists:obligations,id',
            'montant' => 'nullable|numeric|min:0.01',
            'numero_telephone' => ['required', 'string', 'max:20', 'regex:/^(?:\+?261|0)3[23478]\d{7}$/'],
            'operateur' => ['required', 'in:orange_money,mvola,airtel_money'],
        ]);

        $numeroTelephone = $validated['numero_telephone'];

        $paiement = DB::transaction(function () use ($request, $validated, $numeroTelephone): Paiement {
            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($validated['obligation_id']);

            abort_unless(
                $request->user()->role !== 'contribuables'
                    || $obligation->contribuable_id === $request->user()->id,
                404
            );

            if (in_array($obligation->statut, [
                'annulee',
                'payee',
                'exoneree',
                'partiellement_exoneree',
            ], true)) {
                throw ValidationException::withMessages([
                    'obligation_id' => __('Cette obligation ne peut plus être payée.'),
                ]);
            }

            if ($obligation->exonerations()
                ->where(fn ($query) => $query
                    ->where('statut', 'en_attente')
                    ->orWhere(fn ($query) => $query
                        ->where('statut', 'approuvee')
                        ->whereNull('date_inscription_comptable')))
                ->exists()) {
                throw ValidationException::withMessages([
                    'obligation_id' => __('Une demande d’exonération est en cours pour cette obligation.'),
                ]);
            }

            $resteAPayer = (float) $obligation->reste_a_payer;
            $paiementsEnAttente = (float) Paiement::query()
                ->where('obligation_id', $obligation->id)
                ->where('statut', 'pending')
                ->sum('montant');
            $montantDisponible = max(0, $resteAPayer - $paiementsEnAttente);
            $montant = (float) ($validated['montant'] ?? $montantDisponible);

            if ($montantDisponible <= 0) {
                throw ValidationException::withMessages([
                    'obligation_id' => __('Cette obligation est déjà payée ou fait l’objet d’un paiement en attente.'),
                ]);
            }

            if ($montant > $montantDisponible) {
                throw ValidationException::withMessages([
                    'montant' => __('Le montant dépasse le reste disponible à payer sur cette obligation.'),
                ]);
            }

            if (
                ! $obligation->taxe?->partiel
                && round($montant, 2) < round($resteAPayer, 2)
            ) {
                throw ValidationException::withMessages([
                    'montant' => __('Le paiement doit couvrir la totalité du solde : les paiements fractionnés ne sont pas autorisés pour cette taxe.'),
                ]);
            }

            $paiement = Paiement::create([
                'obligation_id' => $obligation->id,
                'initiateur_id' => $request->user()->id,
                'montant' => $montant,
                'moyen' => 'mobile_money',
                'statut' => 'pending',
            ]);

            $transaction = Transaction::create([
                'paiement_id' => $paiement->id,
                'operateur' => $validated['operateur'],
                'numero_telephone' => $numeroTelephone,
                'statut' => 'pending',
            ]);

            return $paiement->load('transaction', 'obligation');
        });

        return response()->json($paiement, 201);
    }

    public function collectableObligations(Request $request)
    {
        abort_unless($request->user()->role === 'agent_collecteur', 403);

        $zoneIds = $request->user()->agent?->zonesAssignees()->pluck('zones.id') ?? collect();
        $query = Obligation::query()
            ->with([
                'contribuable:id,nom,prenom,email',
                'contribuable.contribuable:id,user_id,reference,zone_id',
                'taxe:id,libelle,code',
            ])
            ->withSum([
                'paiements as paiements_en_attente' => fn (Builder $payments) => $payments
                    ->where('statut', 'pending'),
            ], 'montant')
            ->whereIn('statut', ['a_payer', 'en_retard', 'partiellement_payee'])
            ->whereRaw('montant_du > montant_paye + montant_exonere')
            ->whereHas(
                'contribuable.contribuable',
                fn (Builder $profile) => $profile->whereIn('zone_id', $zoneIds)
            )
            ->whereDoesntHave('exonerations', fn (Builder $exonerations) => $exonerations
                ->where('statut', 'en_attente')
                ->orWhere(fn (Builder $exonerations) => $exonerations
                    ->where('statut', 'approuvee')
                    ->whereNull('date_inscription_comptable')));

        return response()->json(
            ApiPagination::forRequest(
                $query->orderBy('date_echeance')->orderBy('id'),
                $request
            )
        );
    }

    public function collectCash(Request $request)
    {
        abort_unless($request->user()->role === 'agent_collecteur', 403);

        $validated = $request->validate([
            'obligation_id' => ['required', 'integer', 'exists:obligations,id'],
            'montant' => ['required', 'numeric', 'min:0.01', 'max:9999999999.99'],
        ]);

        $paiement = DB::transaction(function () use ($request, $validated): Paiement {
            $obligation = Obligation::query()
                ->with(['contribuable.contribuable'])
                ->lockForUpdate()
                ->findOrFail($validated['obligation_id']);

            $agentId = $request->user()->agent?->id;
            $zoneId = $obligation->contribuable?->contribuable?->zone_id;
            $isAssignedZone = $agentId && $zoneId && DB::table('agent_zones')
                ->where('agent_id', $agentId)
                ->where('zone_id', $zoneId)
                ->exists();

            abort_unless($isAssignedZone, 404);

            if (! in_array($obligation->statut, ['a_payer', 'en_retard', 'partiellement_payee'], true)) {
                throw ValidationException::withMessages([
                    'obligation_id' => __('Cette obligation ne peut plus être encaissée.'),
                ]);
            }

            if ($obligation->exonerations()
                ->where(fn (Builder $exonerations) => $exonerations
                    ->where('statut', 'en_attente')
                    ->orWhere(fn (Builder $exonerations) => $exonerations
                        ->where('statut', 'approuvee')
                        ->whereNull('date_inscription_comptable')))
                ->exists()) {
                throw ValidationException::withMessages([
                    'obligation_id' => __('Une demande d’exonération est en cours pour cette obligation.'),
                ]);
            }

            $resteAPayer = (float) $obligation->reste_a_payer;
            $paiementsEnAttente = (float) Paiement::query()
                ->where('obligation_id', $obligation->id)
                ->where('statut', 'pending')
                ->sum('montant');
            $montantDisponible = round(max(0, $resteAPayer - $paiementsEnAttente), 2);
            $montant = round((float) $validated['montant'], 2);

            if ($montantDisponible <= 0 || $montant > $montantDisponible) {
                throw ValidationException::withMessages([
                    'montant' => __('Le montant dépasse le solde disponible à encaisser.'),
                ]);
            }

            if (
                ! $obligation->taxe?->partiel
                && $montant < $montantDisponible
            ) {
                throw ValidationException::withMessages([
                    'montant' => __('Le paiement doit couvrir la totalité du solde : les paiements fractionnés ne sont pas autorisés pour cette taxe.'),
                ]);
            }

            $paiement = Paiement::create([
                'obligation_id' => $obligation->id,
                'initiateur_id' => $request->user()->id,
                'montant' => $montant,
                'moyen' => 'especes',
                'statut' => 'pending',
                'virement_deadline_at' => $this->cashTransferDeadline(),
            ]);

            $paiement = $paiement->fresh()->load([
                'obligation.contribuable.contribuable',
                'obligation.taxe',
                'initiateur',
                'recu',
            ]);

            $this->notifyFinancialManagers($paiement, CashPaymentNotification::COLLECTION_RECORDED);

            return $paiement;
        });

        return response()->json($paiement, 201);
    }

    public function recordCashTransfer(Request $request, Paiement $paiement)
    {
        abort_unless($request->user()->role === 'agent_collecteur', 403);

        $validated = $request->validate([
            'virement_montant' => ['required', 'numeric', 'min:0.01', 'max:9999999999.99'],
            'virement_reference' => ['required', 'string', 'max:120'],
            'preuve_virement' => ['required', 'file', 'mimes:jpg,jpeg,png,pdf', 'max:5120'],
        ]);

        $payment = DB::transaction(function () use ($request, $paiement, $validated): Paiement {
            $paiement = Paiement::query()
                ->lockForUpdate()
                ->findOrFail($paiement->id);

            abort_unless($paiement->initiateur_id === $request->user()->id, 404);

            if ($paiement->moyen !== 'especes' || $paiement->statut !== 'pending') {
                throw ValidationException::withMessages([
                    'paiement' => __('Seul un encaissement en espèces en cours peut recevoir un virement.'),
                ]);
            }

            if ($paiement->virement_effectue_at !== null) {
                throw ValidationException::withMessages([
                    'virement_reference' => __('Un virement a déjà été enregistré pour cet encaissement.'),
                ]);
            }

            if ($paiement->virement_deadline_at === null) {
                throw ValidationException::withMessages([
                    'paiement' => __('La date limite du virement est indisponible pour cet encaissement.'),
                ]);
            }

            $now = now();

            if ($now->gte($paiement->virement_deadline_at)) {
                throw ValidationException::withMessages([
                    'virement_reference' => __('La déclaration du virement doit être faite avant 20 h.'),
                ]);
            }

            $transferAmount = round((float) $validated['virement_montant'], 2);
            $cashAmount = round((float) $paiement->montant, 2);

            if (number_format($transferAmount, 2, '.', '') !== number_format($cashAmount, 2, '.', '')) {
                throw ValidationException::withMessages([
                    'virement_montant' => __('Le montant viré doit correspondre exactement au montant encaissé.'),
                ]);
            }

            $proofPath = $validated['preuve_virement']->store('cash-transfers', 'local');

            if ($proofPath === false) {
                throw new \RuntimeException('Impossible d’enregistrer le justificatif du virement.');
            }

            $paiement->update([
                'virement_montant' => $transferAmount,
                'virement_reference' => trim($validated['virement_reference']),
                'virement_justificatif' => $proofPath,
                'virement_effectue_at' => $now,
            ]);

            $paiement = $paiement->fresh()->load([
                'obligation.contribuable.contribuable',
                'obligation.taxe',
                'initiateur',
                'recu',
            ]);

            $this->notifyFinancialManagers($paiement, CashPaymentNotification::VALIDATION_REQUESTED);

            return $paiement;
        });

        return response()->json($payment);
    }

    public function downloadCashTransferProof(Request $request, Paiement $paiement)
    {
        $user = $request->user();
        $isCollectorOwner = $user->role === 'agent_collecteur'
            && $paiement->initiateur_id === $user->id;
        abort_unless($user->role === 'responsable_financière' || $isCollectorOwner, 403);

        $path = $paiement->virement_justificatif;
        abort_unless(
            is_string($path)
            && $path !== ''
            && Storage::disk('local')->exists($path),
            404
        );

        return Storage::disk('local')->download($path);
    }

    public function show(Request $request, Paiement $paiement)
    {
        $this->authorizePaymentVisibility($request, $paiement);

        $paiement->loadMissing([
            'recu',
            'obligation.contribuable.contribuable',
        ]);

        if ($paiement->recu) {
            $contribuable = $paiement->obligation?->contribuable?->contribuable;

            if ($contribuable) {
                QrCode::ensureActiveFor($contribuable);
            }
        }

        return response()->json($paiement->load([
            'obligation.contribuable.contribuable.qrCodes' => fn ($query) => $query
                ->where('is_active', true),
            'obligation.taxe',
            'transaction',
            'initiateur',
            'recu',
        ]));
    }

    public function verify(Request $request, Paiement $paiement)
    {
        abort_unless($request->user()->role === 'responsable_financière', 403);

        return response()->json($paiement->fresh()->load([
            'obligation.contribuable.contribuable',
            'obligation.taxe',
            'transaction',
            'initiateur',
            'recu',
        ]));
    }

    public function approveCash(Request $request, Paiement $paiement)
    {
        abort_unless($request->user()->role === 'responsable_financière', 403);

        $payment = DB::transaction(function () use ($paiement): Paiement {
            $paiement = Paiement::query()
                ->lockForUpdate()
                ->findOrFail($paiement->id);

            if ($paiement->moyen !== 'especes') {
                throw ValidationException::withMessages([
                    'paiement' => __('Seuls les paiements en espèces peuvent être validés depuis cette action.'),
                ]);
            }

            if ($paiement->statut === 'succes') {
                return $paiement->fresh()->load([
                    'obligation.contribuable.contribuable',
                    'obligation.taxe',
                    'initiateur',
                    'recu',
                ]);
            }

            if ($paiement->statut !== 'pending') {
                throw ValidationException::withMessages([
                    'paiement' => __('Ce paiement ne peut plus être validé.'),
                ]);
            }

            if (
                ! $this->cashTransferMatches($paiement)
                || ! is_string($paiement->virement_justificatif)
                || ! Storage::disk('local')->exists($paiement->virement_justificatif)
            ) {
                throw ValidationException::withMessages([
                    'paiement' => __('Un virement effectué dans le délai, de même montant et accompagné de son justificatif est requis avant validation.'),
                ]);
            }

            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($paiement->obligation_id);

            if (! in_array($obligation->statut, ['a_payer', 'en_retard', 'partiellement_payee'], true)) {
                throw ValidationException::withMessages([
                    'paiement' => __('Cette obligation ne peut plus recevoir de paiement.'),
                ]);
            }

            if ($obligation->exonerations()
                ->where(fn (Builder $exonerations) => $exonerations
                    ->where('statut', 'en_attente')
                    ->orWhere(fn (Builder $exonerations) => $exonerations
                        ->where('statut', 'approuvee')
                        ->whereNull('date_inscription_comptable')))
                ->exists()) {
                throw ValidationException::withMessages([
                    'paiement' => __('Une demande d’exonération est en cours pour cette obligation.'),
                ]);
            }

            $otherPendingPayments = (float) Paiement::query()
                ->where('obligation_id', $obligation->id)
                ->where('statut', 'pending')
                ->where('id', '!=', $paiement->id)
                ->sum('montant');
            $availableAmount = round(max(
                0,
                (float) $obligation->reste_a_payer - $otherPendingPayments
            ), 2);
            $paymentAmount = round((float) $paiement->montant, 2);

            if ($paymentAmount > $availableAmount) {
                throw ValidationException::withMessages([
                    'paiement' => __('Le montant à valider dépasse le solde encore disponible.'),
                ]);
            }

            $paiement->update(['statut' => 'succes']);
            $obligation->update([
                'montant_paye' => round((float) $obligation->montant_paye + $paymentAmount, 2),
            ]);
            $obligation->refresh()->updateFinancialStatus();

            $paiement->recu()->create([
                'montant' => $paymentAmount,
                'date_emission' => now(),
                'statut' => 'valide',
            ]);

            $paiement = $paiement->fresh()->load([
                'obligation.contribuable.contribuable',
                'obligation.taxe',
                'initiateur',
                'recu',
            ]);
            $paiement->initiateur?->notify(
                new CashPaymentNotification(
                    $paiement,
                    CashPaymentNotification::VALIDATED,
                    (float) $paiement->obligation?->reste_a_payer,
                )
            );
            $paiement->obligation?->contribuable?->notify(
                new CashPaymentNotification($paiement, CashPaymentNotification::VALIDATED)
            );

            return $paiement;
        });

        return response()->json($payment);
    }

    public function rejectCash(Request $request, Paiement $paiement)
    {
        abort_unless($request->user()->role === 'responsable_financière', 403);

        $validated = $request->validate([
            'motif_refus' => ['required', 'string', 'max:1000'],
        ]);
        $reason = trim($validated['motif_refus']);

        if ($reason === '') {
            throw ValidationException::withMessages([
                'motif_refus' => __('La raison du refus est obligatoire.'),
            ]);
        }

        $payment = DB::transaction(function () use ($paiement, $reason): Paiement {
            $paiement = Paiement::query()
                ->lockForUpdate()
                ->findOrFail($paiement->id);

            if ($paiement->moyen !== 'especes') {
                throw ValidationException::withMessages([
                    'paiement' => __('Seuls les paiements en espèces peuvent être refusés depuis cette action.'),
                ]);
            }

            if ($paiement->statut === 'echec' && filled($paiement->motif_refus)) {
                return $paiement->fresh()->load([
                    'obligation.contribuable.contribuable',
                    'obligation.taxe',
                    'initiateur',
                    'recu',
                ]);
            }

            if ($paiement->statut !== 'pending') {
                throw ValidationException::withMessages([
                    'paiement' => __('Ce paiement ne peut plus être refusé.'),
                ]);
            }

            $paiement->update([
                'statut' => 'echec',
                'motif_refus' => $reason,
            ]);
            $paiement = $paiement->fresh()->load([
                'obligation.contribuable.contribuable',
                'obligation.taxe',
                'initiateur',
                'recu',
            ]);

            $paiement->initiateur?->notify(
                new CashPaymentNotification(
                    $paiement,
                    CashPaymentNotification::REJECTED,
                    reason: $reason,
                )
            );
            $paiement->obligation?->contribuable?->notify(
                new CashPaymentNotification(
                    $paiement,
                    CashPaymentNotification::REJECTED,
                    reason: $reason,
                )
            );

            return $paiement;
        });

        return response()->json($payment);
    }

    private function authorizePaymentVisibility(Request $request, Paiement $paiement): void
    {
        $user = $request->user();

        if ($user->role === 'contribuables') {
            abort_unless(
                $paiement->obligation()->where('contribuable_id', $user->id)->exists(),
                404
            );
        } elseif ($user->role === 'agent_collecteur') {
            abort_unless($paiement->initiateur_id === $user->id, 404);
        }
    }

    private function cashTransferDeadline(): Carbon
    {
        $localNow = Carbon::now(self::CASH_TRANSFER_TIMEZONE);
        $deadline = $localNow->copy()->addDay()->setTime(20, 0);

        return $deadline->setTimezone(config('app.timezone'));
    }

    private function cashTransferMatches(Paiement $paiement): bool
    {
        if (
            $paiement->virement_effectue_at === null
            || $paiement->virement_deadline_at === null
            || ! filled($paiement->virement_reference)
            || $paiement->virement_montant === null
        ) {
            return false;
        }

        return $paiement->virement_effectue_at->lt($paiement->virement_deadline_at)
            && number_format((float) $paiement->virement_montant, 2, '.', '')
                === number_format((float) $paiement->montant, 2, '.', '');
    }

    private function notifyFinancialManagers(Paiement $paiement, string $event): void
    {
        User::query()
            ->where('role', 'responsable_financière')
            ->where('is_active', true)
            ->get()
            ->each(function (User $manager) use ($paiement, $event): void {
                if ($manager->hasPermission('paiements.verify')) {
                    $manager->notify(new CashPaymentNotification($paiement, $event));
                }
            });
    }
}
