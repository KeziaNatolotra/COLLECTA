<?php

use App\Models\User;
use App\Notifications\UserLoginNotification;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Auth;

test('active mobile users receive a bearer token accepted by the API', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $administrator = User::factory()->create(['role' => 'administrateur']);
    $user = User::factory()->create();

    $response = $this->postJson('/api/mobile/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertOk()
        ->assertJsonPath('user.id', $user->id)
        ->assertJsonPath('user.role', 'contribuables')
        ->assertJsonStructure(['token', 'user', 'permissions']);

    $this->assertDatabaseCount('personal_access_tokens', 1);
    $this->assertDatabaseHas('notifications', [
        'notifiable_id' => $administrator->id,
        'type' => UserLoginNotification::class,
    ]);

    $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);

    $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
        ->getJson('/api/obligations')
        ->assertOk();

    $this->withHeader('Authorization', 'Bearer '.$response->json('token'))
        ->getJson('/api/paiements')
        ->assertOk();
});

test('mobile login rejects invalid credentials with a validation response', function () {
    $user = User::factory()->create();

    $this->postJson('/api/mobile/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    $this->assertDatabaseCount('personal_access_tokens', 0);
});

test('mobile login rejects inactive accounts with a validation response', function () {
    $user = User::factory()->create(['is_active' => false]);

    $this->postJson('/api/mobile/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    $this->assertDatabaseCount('personal_access_tokens', 0);
});

test('mobile logout revokes the bearer token', function () {
    $user = User::factory()->create();
    $token = $user->createToken('mobile')->plainTextToken;

    $this->withHeader('Authorization', 'Bearer '.$token)
        ->postJson('/api/mobile/logout')
        ->assertOk();

    $this->assertDatabaseCount('personal_access_tokens', 0);

    Auth::forgetGuards();

    $this->withHeader('Authorization', 'Bearer '.$token)
        ->getJson('/api/user')
        ->assertUnauthorized();
});

test('mobile login refuses accounts outside mobile roles', function () {
    $user = User::factory()->create(['role' => 'responsable_commune']);

    $this->postJson('/api/mobile/login', [
        'email' => $user->email,
        'password' => 'password',
    ])->assertForbidden();

    $this->assertDatabaseCount('personal_access_tokens', 0);
});
