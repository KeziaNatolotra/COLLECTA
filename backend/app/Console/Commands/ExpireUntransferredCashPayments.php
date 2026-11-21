<?php

namespace App\Console\Commands;

use App\Models\Paiement;
use App\Notifications\CashPaymentNotification;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class ExpireUntransferredCashPayments extends Command
{
    protected $signature = 'cash:reject-untransferred';

    protected $description = 'Refuse les encaissements en espèces sans virement avant 20 h.';

    public function handle(): int
    {
        $now = now(config('app.timezone'));
        $rejectedCount = 0;

        Paiement::query()
            ->where('moyen', 'especes')
            ->where('statut', 'pending')
            ->whereNull('virement_effectue_at')
            ->whereNotNull('virement_deadline_at')
            ->where('virement_deadline_at', '<=', $now)
            ->select('id')
            ->orderBy('id')
            ->chunkById(100, function ($payments) use (&$rejectedCount): void {
                foreach ($payments as $payment) {
                    if ($this->rejectIfExpired((int) $payment->id)) {
                        $rejectedCount++;
                    }
                }
            });

        $this->info("Encaissements refusés automatiquement : {$rejectedCount}.");

        return self::SUCCESS;
    }

    private function rejectIfExpired(int $paymentId): bool
    {
        return DB::transaction(function () use ($paymentId): bool {
            $payment = Paiement::query()
                ->lockForUpdate()
                ->find($paymentId);

            if (
                ! $payment
                || $payment->moyen !== 'especes'
                || $payment->statut !== 'pending'
                || $payment->virement_effectue_at !== null
                || $payment->virement_deadline_at === null
                || $payment->virement_deadline_at->gt(now(config('app.timezone')))
            ) {
                return false;
            }

            $payment->update([
                'statut' => 'echec',
                'motif_refus' => CashPaymentNotification::MISSED_TRANSFER_REASON,
            ]);
            $payment->load([
                'obligation.contribuable',
                'initiateur',
            ]);

            $payment->initiateur?->notify(
                new CashPaymentNotification(
                    $payment,
                    CashPaymentNotification::REJECTED,
                    reason: CashPaymentNotification::MISSED_TRANSFER_REASON,
                )
            );
            $payment->obligation?->contribuable?->notify(
                new CashPaymentNotification(
                    $payment,
                    CashPaymentNotification::REJECTED,
                    reason: CashPaymentNotification::MISSED_TRANSFER_REASON,
                )
            );

            return true;
        });
    }
}
