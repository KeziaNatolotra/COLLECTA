<?php

use App\Models\User;
use Database\Seeders\UserSeeder;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Hash;

test('creates the initial administrator using the configured password', function () {
    Config::set('app.initial_admin_password', 'a-strong-password-123');

    $this->seed(UserSeeder::class);

    $admin = User::where('email', 'admin@commune.mg')->firstOrFail();

    expect($admin->nom)->toBe('RAZANAKOTO')
        ->and($admin->prenom)->toBe('Jean batiste')
        ->and($admin->role)->toBe('administrateur')
        ->and($admin->is_active)->toBeTrue()
        ->and(Hash::check('a-strong-password-123', $admin->password))->toBeTrue();
});

test('does not replace the password of an existing administrator', function () {
    $admin = User::factory()->create([
        'email' => 'admin@commune.mg',
        'password' => 'existing-admin-password',
        'role' => 'administrateur',
    ]);

    Config::set('app.initial_admin_password', null);

    $this->seed(UserSeeder::class);

    expect(User::findOrFail($admin->id)->password)
        ->toBe($admin->password);
});

test('requires a strong configured password to create the initial administrator', function () {
    Config::set('app.initial_admin_password', 'short');

    expect(fn () => $this->seed(UserSeeder::class))
        ->toThrow(RuntimeException::class);
});
