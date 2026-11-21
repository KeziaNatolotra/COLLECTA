<?php

namespace App\Notifications;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class UserLoginNotification extends Notification
{
    use Queueable;

    public function __construct(private readonly User $user) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        $name = trim(($this->user->prenom ?? '').' '.($this->user->nom ?? ''));
        $name = $name !== '' ? $name : $this->user->email;

        return [
            'type' => 'user.login',
            'title' => __('Nouvelle connexion'),
            'message' => __(':name vient de se connecter à la plateforme.', ['name' => $name]),
            'user_id' => $this->user->id,
            'user_name' => $name,
            'user_role' => $this->user->role,
        ];
    }
}
