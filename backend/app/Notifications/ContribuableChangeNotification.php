<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ContribuableChangeNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $title,
        private readonly string $message,
        private readonly int $changeRequestId,
        private readonly string $status,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'title' => __($this->title),
            'message' => __($this->message),
            'change_request_id' => $this->changeRequestId,
            'status' => $this->status,
            'url' => $this->status === 'pending'
                ? '/contribuable'
                : '/contribuable/'.$notifiable->getKey(),
        ];
    }
}
