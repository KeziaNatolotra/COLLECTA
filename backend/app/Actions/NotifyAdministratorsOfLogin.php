<?php

namespace App\Actions;

use App\Models\User;
use App\Notifications\UserLoginNotification;
use Illuminate\Support\Facades\Notification;

class NotifyAdministratorsOfLogin
{
    public function notify(User $user): void
    {
        $administrators = User::query()
            ->where('role', 'administrateur')
            ->get();

        Notification::send($administrators, new UserLoginNotification($user));
    }
}
