<?php

use App\Models\User;
use App\Notifications\UserLoginNotification;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

test('users can authenticate through the API', function () {
    $user = User::factory()->create();

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);

    $this->assertAuthenticated('web');
});

test('successful API login creates a notification for administrators only', function () {
    $administrator = User::factory()->create(['role' => 'administrateur']);
    $otherUser = User::factory()->create(['role' => 'contribuables']);
    $user = User::factory()->create([
        'nom' => 'Rakoto',
        'prenom' => 'Mina',
        'role' => 'contribuables',
    ]);

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])
        ->assertOk();

    $notification = DB::table('notifications')
        ->where('notifiable_id', $administrator->id)
        ->where('type', UserLoginNotification::class)
        ->first();

    $this->assertDatabaseMissing('notifications', [
        'notifiable_id' => $otherUser->id,
        'type' => UserLoginNotification::class,
    ]);

    expect($notification)->not->toBeNull()
        ->and(json_decode($notification->data, true))->toMatchArray([
            'type' => 'user.login',
            'title' => 'Nouvelle connexion',
            'user_id' => $user->id,
            'user_name' => 'Mina Rakoto',
            'user_role' => 'contribuables',
        ]);
});

test('users cannot authenticate with an invalid password', function () {
    $user = User::factory()->create();

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'wrong-password',
        ])->assertUnprocessable();

    $this->assertGuest();
    $this->assertDatabaseCount('notifications', 0);
});

test('inactive users cannot authenticate', function () {
    $user = User::factory()->create(['is_active' => false]);

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertUnprocessable();

    $this->assertGuest();
});

test('authenticated users can retrieve their API identity and log out', function () {
    $user = User::factory()->create();

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/login', [
            'email' => $user->email,
            'password' => 'password',
        ])->assertOk();

    $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/logout')->assertOk();

    Auth::forgetGuards();

    $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/user')
        ->assertUnauthorized();
});

test('guests cannot retrieve the authenticated API identity', function () {
    $this->getJson('/api/user')->assertUnauthorized();
});
