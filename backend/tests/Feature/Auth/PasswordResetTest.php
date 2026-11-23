<?php

use App\Models\PasswordResetRequest;
use App\Models\Role;
use App\Models\User;
use App\Notifications\PasswordResetRequestAdminNotification;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;

test('password reset request waits for administrator approval', function () {
    Notification::fake();
    $user = User::factory()->create();
    $administrator = User::factory()->create(['role' => 'administrateur']);

    $this->postJson('/api/forgot-password', ['email' => $user->email])
        ->assertOk()
        ->assertJsonPath(
            'message',
            'Si le compte existe, la demande a été transmise à l’administrateur pour validation.'
        );

    expect(PasswordResetRequest::query()->where('user_id', $user->id)->value('status'))
        ->toBe('pending')
        ->and(DB::table('password_reset_tokens')->where('email', $user->email)->exists())
        ->toBeFalse();

    Notification::assertSentTo($administrator, PasswordResetRequestAdminNotification::class);
    Notification::assertNotSentTo($user, ResetPassword::class);
});

test('password reset requests do not reveal whether an account exists', function () {
    $this->postJson('/api/forgot-password', ['email' => 'unknown@example.test'])
        ->assertOk()
        ->assertJsonPath(
            'message',
            'Si le compte existe, la demande a été transmise à l’administrateur pour validation.'
        );

    expect(PasswordResetRequest::query()->count())->toBe(0);
});

test('administrator approval sends the reset link and records the reviewer', function () {
    Notification::fake();
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::factory()->create(['role' => 'administrateur']);
    $user = User::factory()->create();
    $resetRequest = PasswordResetRequest::query()->create(['user_id' => $user->id]);

    $this->actingAs($administrator, 'sanctum')
        ->getJson('/api/password-reset-requests')
        ->assertOk()
        ->assertJsonPath('data.0.status', 'pending')
        ->assertJsonPath('data.0.user.email', $user->email);

    $this->actingAs($administrator, 'sanctum')
        ->postJson("/api/password-reset-requests/{$resetRequest->id}/approve")
        ->assertOk()
        ->assertJsonPath('request.status', 'approved')
        ->assertJsonPath('request.reviewer.id', $administrator->id);

    $this->actingAs($administrator, 'sanctum')
        ->postJson("/api/password-reset-requests/{$resetRequest->id}/approve")
        ->assertStatus(409);

    Notification::assertSentTo(
        $user,
        ResetPassword::class,
        fn (ResetPassword $notification): bool => str_starts_with(
            $notification->toMail($user)->actionUrl,
            config('app.frontend_url').'/reset-password/'
        )
    );
    expect($resetRequest->fresh()->status)->toBe('approved')
        ->and($resetRequest->fresh()->reviewed_by)->toBe($administrator->id);
});

test('administrator can reject a reset request without sending a reset link', function () {
    Notification::fake();
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::factory()->create(['role' => 'administrateur']);
    $user = User::factory()->create();
    $resetRequest = PasswordResetRequest::query()->create(['user_id' => $user->id]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson("/api/password-reset-requests/{$resetRequest->id}/reject")
        ->assertOk()
        ->assertJsonPath('request.status', 'rejected');

    Notification::assertNotSentTo($user, ResetPassword::class);
});

test('only administrators can review password reset requests', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $user = User::factory()->create();
    $resetRequest = PasswordResetRequest::query()->create(['user_id' => $user->id]);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/password-reset-requests')
        ->assertForbidden();

    $this->actingAs($user, 'sanctum')
        ->postJson("/api/password-reset-requests/{$resetRequest->id}/approve")
        ->assertForbidden();

    expect($resetRequest->fresh()->status)->toBe('pending');
});

test('password can be reset with a valid token', function () {
    $user = User::factory()->create();
    PasswordResetRequest::query()->create([
        'user_id' => $user->id,
        'status' => 'approved',
    ]);
    $token = Password::broker()->createToken($user);

    $this->postJson('/api/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertOk();

    expect(Hash::check('new-password', $user->fresh()->password))->toBeTrue();
});

test('a valid token cannot reset the password before administrator approval', function () {
    $user = User::factory()->create();
    $resetRequest = PasswordResetRequest::query()->create(['user_id' => $user->id]);
    $token = Password::broker()->createToken($user);

    $this->postJson('/api/reset-password', [
        'token' => $token,
        'email' => $user->email,
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    expect($resetRequest->fresh()->status)->toBe('pending')
        ->and(Hash::check('password', $user->fresh()->password))->toBeTrue();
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
