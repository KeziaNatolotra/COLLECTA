<?php

namespace App\Console\Commands;

use App\Models\Obligation;
use App\Notifications\ObligationGeneratedNotification;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;

class NotifyOverdueObligations extends Command
{
    protected $signature = 'obligations:notify-overdue';

    protected $description = 'Met à jour les obligations échues et notifie les contribuables concernés';

    public function handle(): int
    {
        $notified = 0;

        Obligation::query()
            ->with(['contribuable.notificationSettings', 'taxe'])
            ->whereDate('date_echeance', '<', today())
            ->whereIn('statut', [
                'a_payer',
                'partiellement_payee',
                'partiellement_exoneree',
                'en_retard',
            ])
            ->whereRaw('montant_du > montant_paye + montant_exonere')
            ->chunkById(100, function (Collection $obligations) use (&$notified): void {
                foreach ($obligations as $obligation) {
                    if ($obligation->statut !== 'en_retard') {
                        $obligation->update(['statut' => 'en_retard']);
                    }

                    $contribuable = $obligation->contribuable;
                    if (! $contribuable) {
                        continue;
                    }

                    $preferences = $contribuable->notificationSettings?->preferences ?? [];
                    if (! ($preferences['overdue'] ?? true)) {
                        continue;
                    }

                    $alreadyNotified = $contribuable->notifications()
                        ->where('type', ObligationGeneratedNotification::class)
                        ->where('data->type', 'obligation.overdue')
                        ->where('data->obligation_id', $obligation->id)
                        ->exists();

                    if ($alreadyNotified) {
                        continue;
                    }

                    $contribuable->notify(new ObligationGeneratedNotification(
                        $obligation,
                        'overdue'
                    ));
                    $notified++;
                }
            });

        $this->info("Notifications de retard envoyées : {$notified}.");

        return self::SUCCESS;
    }
}
