<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

test('password reset link can be requested through the API', function () {
    Notification::fake();
    $user = User::factory()->create();

    $this->postJson('/api/forgot-password', ['email' => $user->email])
        ->assertOk()
        ->assertJsonPath('message', 'Si le compte existe, un lien de réinitialisation sera envoyé.');

    Notification::assertSentTo(
        $user,
        ResetPassword::class,
        fn (ResetPassword $notification): bool => str_starts_with(
            $notification->toMail($user)->actionUrl,
            config('app.frontend_url').'/reset-password/'
        )
    );
});

test('password reset requests do not reveal whether an account exists', function () {
    $this->postJson('/api/forgot-password', ['email' => 'unknown@example.test'])
        ->assertOk()
        ->assertJsonPath('message', 'Si le compte existe, un lien de réinitialisation sera envoyé.');
});

test('password can be reset with a valid token', function () {
    $user = User::factory()->create();
    $token = Password::broker()->createToken($user);

    $this->postJson('/api/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertOk();

    expect(Hash::check('new-password', $user->fresh()->password))->toBeTrue();
});

test('password cannot be reset with an invalid token', function () {
    $user = User::factory()->create();

    $this->postJson('/api/reset-password', [
        'token' => 'invalid-token',
        'email' => $user->email,
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});
