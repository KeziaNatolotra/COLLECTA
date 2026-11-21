<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class ExonerationNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly string $title,
        private readonly string $message,
        private readonly int $exonerationId,
        private readonly string $status,
        private readonly string $url,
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
            'exoneration_id' => $this->exonerationId,
            'status' => $this->status,
            'url' => $this->url,
        ];
    }
}
