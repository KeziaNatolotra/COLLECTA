<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class SyncCompletedNotification extends Notification
{
    use Queueable;

    public function __construct(private readonly int $operationCount) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        return [
            'type' => 'sync.completed',
            'title' => __('Synchronisation terminée'),
            'message' => __(':count contrôle(s) synchronisé(s).', ['count' => $this->operationCount]),
            'operation_count' => $this->operationCount,
        ];
    }
}
