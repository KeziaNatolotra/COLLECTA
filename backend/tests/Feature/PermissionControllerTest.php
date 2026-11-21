<?php

use App\Models\Permission;
use App\Models\Role;
use App\Models\User;

beforeEach(function () {
    $role = Role::create([
        'nom' => 'administrateur',
        'description' => 'Rôle de test des permissions',
        'is_active' => true,
    ]);

    $viewPermission = Permission::create([
        'nom' => 'permissions.view',
        'description' => 'Consulter les permissions',
        'is_active' => true,
    ]);
    $managePermission = Permission::create([
        'nom' => 'permissions.manage',
        'description' => 'Gérer les permissions',
        'is_active' => true,
    ]);

    $role->permissions()->attach([
        $viewPermission->id,
        $managePermission->id,
    ]);

    $this->permissionManager = User::create([
        'nom' => 'Gestionnaire',
        'prenom' => 'Permissions',
        'email' => 'permission-manager@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);
});

test('a permission viewer can list permissions', function () {
    $permission = Permission::create([
        'nom' => 'taxes.view',
        'description' => 'Consulter les taxes',
        'is_active' => true,
    ]);

    $this->actingAs($this->permissionManager, 'sanctum')
        ->getJson('/api/permissions')
        ->assertOk()
        ->assertJsonFragment([
            'id' => $permission->id,
            'nom' => 'taxes.view',
        ]);

});

test('a permission viewer can view a permission', function () {
    $permission = Permission::create([
        'nom' => 'taxes.view',
        'description' => 'Consulter les taxes',
        'is_active' => true,
    ]);

    $this->actingAs($this->permissionManager, 'sanctum')
        ->getJson("/api/permissions/{$permission->id}")
        ->assertOk()
        ->assertJsonPath('permission.nom', 'taxes.view');
});

test('a manager can create a permission with the default active status', function () {
    $this->actingAs($this->permissionManager, 'sanctum')
        ->postJson('/api/permissions', [
            'nom' => 'taxes.export',
            'description' => 'Exporter les taxes',
        ])
        ->assertCreated()
        ->assertJsonPath('permission.nom', 'taxes.export')
        ->assertJsonPath('permission.is_active', true);

    $this->assertDatabaseHas('permissions', [
        'nom' => 'taxes.export',
        'description' => 'Exporter les taxes',
        'is_active' => true,
    ]);
});

test('a manager cannot create a permission with an invalid code', function () {
    $this->actingAs($this->permissionManager, 'sanctum')
        ->postJson('/api/permissions', [
            'nom' => 'Taxes View',
            'description' => 'Code invalide',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('nom');

    $this->assertDatabaseMissing('permissions', ['nom' => 'Taxes View']);
});

test('a manager cannot create a duplicate permission code', function () {
    Permission::create([
        'nom' => 'taxes.export',
        'description' => 'Exporter les taxes',
        'is_active' => true,
    ]);

    $this->actingAs($this->permissionManager, 'sanctum')
        ->postJson('/api/permissions', [
            'nom' => 'taxes.export',
            'description' => 'Code déjà utilisé',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('nom');
});

test('a manager can update a permission description and status', function () {
    $permission = Permission::create([
        'nom' => 'taxes.export',
        'description' => 'Description initiale',
        'is_active' => true,
    ]);

    $this->actingAs($this->permissionManager, 'sanctum')
        ->putJson("/api/permissions/{$permission->id}", [
            'description' => 'Nouvelle description',
            'is_active' => false,
            'nom' => 'taxes.changed',
        ])
        ->assertOk()
        ->assertJsonPath('permission.nom', 'taxes.export')
        ->assertJsonPath('permission.description', 'Nouvelle description')
        ->assertJsonPath('permission.is_active', false);

    $this->assertDatabaseHas('permissions', [
        'id' => $permission->id,
        'nom' => 'taxes.export',
        'description' => 'Nouvelle description',
        'is_active' => false,
    ]);
});

test('the permission management access cannot be disabled', function () {
    $permission = Permission::where('nom', 'permissions.manage')->firstOrFail();

    $this->actingAs($this->permissionManager, 'sanctum')
        ->putJson("/api/permissions/{$permission->id}", [
            'description' => $permission->description,
            'is_active' => false,
        ])
        ->assertUnprocessable()
        ->assertJsonPath(
            'message',
            'Cette permission système ne peut pas être désactivée.',
        );

    $this->assertDatabaseHas('permissions', [
        'id' => $permission->id,
        'is_active' => true,
    ]);
});

test('the permission view access cannot be disabled', function () {
    $viewPermission = Permission::where('nom', 'permissions.view')->firstOrFail();
    $this->actingAs($this->permissionManager, 'sanctum')
        ->putJson("/api/permissions/{$viewPermission->id}", [
            'description' => $viewPermission->description,
            'is_active' => false,
        ])
        ->assertUnprocessable()
        ->assertJsonPath(
            'message',
            'Cette permission système ne peut pas être désactivée.',
        );
});

test('a user without permission management rights cannot create permissions', function () {
    $role = Role::where('nom', 'administrateur')->firstOrFail();
    $role->permissions()->detach(
        Permission::where('nom', 'permissions.manage')->firstOrFail()->id,
    );

    $viewer = User::create([
        'nom' => 'Lecteur',
        'prenom' => 'Permissions',
        'email' => 'permission-viewer@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $this->actingAs($viewer, 'sanctum')
        ->postJson('/api/permissions', [
            'nom' => 'taxes.export',
            'description' => 'Exporter les taxes',
        ])
        ->assertForbidden();

    $this->assertDatabaseMissing('permissions', ['nom' => 'taxes.export']);
});

test('an unauthenticated user cannot list permissions', function () {
    $this->getJson('/api/permissions')->assertUnauthorized();
});

test('permission management is restricted to administrators', function () {
    $role = Role::create([
        'nom' => 'permission-manager-non-admin',
        'description' => 'Rôle non administrateur',
        'is_active' => true,
    ]);
    $managePermission = Permission::where('nom', 'permissions.manage')->firstOrFail();
    $role->permissions()->attach($managePermission->id);

    $user = User::create([
        'nom' => 'Gestionnaire',
        'prenom' => 'Non administrateur',
        'email' => 'non-admin-permission-manager@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/permissions', [
            'nom' => 'taxes.export',
            'description' => 'Exporter les taxes',
        ])
        ->assertForbidden()
        ->assertJsonPath('message', 'Accès réservé aux administrateurs.');
});

test('system permissions cannot be removed from the administrator role', function () {
    $role = Role::where('nom', 'administrateur')->firstOrFail();

    $this->actingAs($this->permissionManager, 'sanctum')
        ->putJson("/api/roles/{$role->id}/permissions", [
            'permission_ids' => [
                Permission::where('nom', 'permissions.manage')->value('id'),
            ],
        ])
        ->assertUnprocessable()
        ->assertJsonPath(
            'message',
            'Les permissions système de l’administrateur ne peuvent pas être retirées.',
        );

    $this->assertDatabaseHas('role_permissions', [
        'role_id' => $role->id,
        'permission_id' => Permission::where('nom', 'permissions.manage')->value('id'),
    ]);
});
