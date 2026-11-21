<?php

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function grantProfilePermission(User $user, string $permission): void
{
    $role = Role::firstOrCreate(
        ['nom' => $user->role],
        ['description' => 'Rôle de test', 'is_active' => true]
    );

    DB::table('permissions')->updateOrInsert(
        ['nom' => $permission],
        ['description' => 'Permission de test', 'is_active' => true, 'updated_at' => now(), 'created_at' => now()]
    );

    $permissionId = DB::table('permissions')->where('nom', $permission)->value('id');

    DB::table('role_permissions')->updateOrInsert(
        ['role_id' => $role->id, 'permission_id' => $permissionId],
        ['updated_at' => now(), 'created_at' => now()]
    );
}

test('authorized users can read their API profile', function () {
    $user = User::factory()->create(['role' => 'responsable_commune']);
    grantProfilePermission($user, 'profile.view');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/profile')
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);
});

test('authorized users can update their profile information', function () {
    $user = User::factory()->create(['role' => 'responsable_commune']);
    grantProfilePermission($user, 'profile.edit');

    $this->actingAs($user, 'sanctum')
        ->putJson('/api/profile', [
            'nom' => 'Nouveau nom',
            'prenom' => 'Nouveau prénom',
            'email' => $user->email,
        ])
        ->assertOk()
        ->assertJsonPath('user.nom', 'Nouveau nom');

    expect($user->fresh()->nom)->toBe('Nouveau nom');
    expect($user->fresh()->email)->toBe($user->email);
});
