<?php

use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

function createStoredNotificationForTest(User $user, bool $read = false): string
{
    $id = (string) Str::uuid();

    DB::table('notifications')->insert([
        'id' => $id,
        'type' => 'App\\Notifications\\TestNotification',
        'notifiable_type' => User::class,
        'notifiable_id' => $user->id,
        'data' => json_encode([
            'title' => 'Notification de test',
            'message' => 'Contenu de test',
        ], JSON_THROW_ON_ERROR),
        'read_at' => $read ? now() : null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    return $id;
}

test('notification panel endpoints count and mark only the authenticated users unread notifications', function () {
    $user = User::factory()->create(['role' => 'administrateur']);
    $otherUser = User::factory()->create(['role' => 'administrateur']);
    $unreadIds = [
        createStoredNotificationForTest($user),
        createStoredNotificationForTest($user),
    ];
    $readId = createStoredNotificationForTest($user, true);
    $otherUserUnreadId = createStoredNotificationForTest($otherUser);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/notifications/unread-count')
        ->assertOk()
        ->assertJsonPath('count', 2);

    $this->actingAs($user, 'sanctum')
        ->patchJson('/api/notifications/read-all')
        ->assertOk()
        ->assertJsonPath('updated', 2);

    foreach ($unreadIds as $id) {
        expect(DB::table('notifications')->where('id', $id)->value('read_at'))->not->toBeNull();
    }

    expect(DB::table('notifications')->where('id', $readId)->value('read_at'))->not->toBeNull()
        ->and(DB::table('notifications')->where('id', $otherUserUnreadId)->value('read_at'))->toBeNull();
});

test('notification panel endpoints require authentication', function () {
    $this->getJson('/api/notifications/unread-count')->assertUnauthorized();
    $this->patchJson('/api/notifications/read-all')->assertUnauthorized();
});
