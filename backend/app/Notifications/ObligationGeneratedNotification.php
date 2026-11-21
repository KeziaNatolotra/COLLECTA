<?php

namespace App\Notifications;

use App\Models\Obligation;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ObligationGeneratedNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly Obligation $obligation,
        private readonly string $notificationType
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        return [
            'type' => 'obligation.'.$this->notificationType,
            'title' => $this->notificationType === 'overdue'
                ? __('Obligation fiscale en retard')
                : __('Nouvelle obligation fiscale'),
            'message' => $this->obligation->taxe?->libelle,
            'obligation_id' => $this->obligation->id,
            'date_echeance' => $this->obligation->date_echeance?->toDateString(),
            'montant_du' => $this->obligation->montant_du,
        ];
    }
}
