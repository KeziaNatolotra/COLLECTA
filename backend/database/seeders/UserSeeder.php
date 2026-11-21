<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

class UserSeeder extends Seeder
{
    private const ADMIN_EMAIL = 'admin@commune.mg';

    public function run(): void
    {
        if (User::where('email', self::ADMIN_EMAIL)->exists()) {
            return;
        }

        $password = config('app.initial_admin_password');

        if (! is_string($password) || strlen($password) < 12) {
            throw new RuntimeException(
                'Définissez INITIAL_ADMIN_PASSWORD avec au moins 12 caractères avant de lancer les seeders.'
            );
        }

        User::create([
            'nom' => 'RAZANAKOTO',
            'prenom' => 'Jean batiste',
            'email' => self::ADMIN_EMAIL,
            'password' => $password,
            'role' => 'administrateur',
            'is_active' => true,
        ]);
    }
}
