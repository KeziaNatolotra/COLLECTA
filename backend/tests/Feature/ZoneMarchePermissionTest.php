<?php

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;

test('zone and market permissions authorize their resource actions', function () {
    $role = Role::create([
        'nom' => 'gestionnaire-referentiels',
        'description' => 'Gestionnaire des zones et marchés',
        'is_active' => true,
    ]);

    foreach ([
        'zones.create',
        'zones.view',
        'zones.edit',
        'zones.deactivate',
        'marches.create',
        'marches.view',
        'marches.edit',
        'marches.deactivate',
    ] as $permissionName) {
        $permission = Permission::create([
            'nom' => $permissionName,
            'description' => $permissionName,
            'is_active' => true,
        ]);
        $role->permissions()->attach($permission->id);
    }

    $user = User::create([
        'nom' => 'Gestionnaire',
        'prenom' => 'Référentiels',
        'email' => 'gestionnaire-referentiels@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);

    $zoneResponse = $this->actingAs($user, 'sanctum')
        ->postJson('/api/zones', ['nom' => 'Zone autorisée'])
        ->assertCreated();
    $zoneId = $zoneResponse->json('zone.id');

    $this->getJson("/api/zones/{$zoneId}")
        ->assertOk()
        ->assertJsonPath('zone.nom', 'Zone autorisée');

    $this->putJson("/api/zones/{$zoneId}", ['nom' => 'Zone modifiée'])
        ->assertOk();
    $this->assertDatabaseHas('zones', [
        'id' => $zoneId,
        'nom' => 'Zone modifiée',
    ]);

    $this->deleteJson("/api/zones/{$zoneId}")
        ->assertOk();
    $this->assertDatabaseMissing('zones', ['id' => $zoneId]);

    $marcheResponse = $this->postJson('/api/marches', ['nom' => 'Marché autorisé'])
        ->assertCreated();
    $marcheId = $marcheResponse->json('marche.id');

    $this->getJson("/api/marches/{$marcheId}")
        ->assertOk()
        ->assertJsonPath('marche.nom', 'Marché autorisé');

    $this->putJson("/api/marches/{$marcheId}", ['nom' => 'Marché modifié'])
        ->assertOk();
    $this->assertDatabaseHas('marches', [
        'id' => $marcheId,
        'nom' => 'Marché modifié',
    ]);

    $this->deleteJson("/api/marches/{$marcheId}")
        ->assertOk();
    $this->assertDatabaseMissing('marches', ['id' => $marcheId]);
});

test('zone and market actions are denied when their permissions are not assigned', function () {
    $role = Role::create([
        'nom' => 'sans-permission-referentiels',
        'description' => 'Rôle sans permission de gestion',
        'is_active' => true,
    ]);

    $user = User::create([
        'nom' => 'Utilisateur',
        'prenom' => 'Sans permission',
        'email' => 'sans-permission-referentiels@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/zones', ['nom' => 'Zone interdite'])
        ->assertForbidden()
        ->assertJsonPath('message', 'Vous n\'avez pas la permission nécessaire.');

    $this->postJson('/api/marches', ['nom' => 'Marché interdit'])
        ->assertForbidden()
        ->assertJsonPath('message', 'Vous n\'avez pas la permission nécessaire.');

    $this->assertDatabaseMissing('zones', ['nom' => 'Zone interdite']);
    $this->assertDatabaseMissing('marches', ['nom' => 'Marché interdit']);
});
