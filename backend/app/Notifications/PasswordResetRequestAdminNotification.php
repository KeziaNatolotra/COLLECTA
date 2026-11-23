<?php

namespace App\Notifications;

use App\Models\PasswordResetRequest;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class PasswordResetRequestAdminNotification extends Notification
{
    use Queueable;

    public function __construct(
        private readonly PasswordResetRequest $passwordResetRequest,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $user = $this->passwordResetRequest->user;
        $userName = trim(($user->prenom ?? '').' '.($user->nom ?? ''));
        $adminName = trim(($notifiable->prenom ?? '').' '.($notifiable->nom ?? ''));

        return (new MailMessage)
            ->subject(__('Demande de réinitialisation de mot de passe à valider'))
            ->greeting($adminName !== '' ? __('Bonjour :name', ['name' => $adminName]) : __('Bonjour'))
            ->line(__(':name (:email) demande à réinitialiser son mot de passe.', [
                'name' => $userName !== '' ? $userName : $user->email,
                'email' => $user->email,
            ]))
            ->action(
                __('Consulter la demande'),
                rtrim(config('app.frontend_url'), '/').'/password-reset-requests#request-'.$this->passwordResetRequest->id,
            )
            ->line(__('Le lien de réinitialisation ne sera envoyé qu’après votre approbation.'));
    }
}
