<?php

use App\Models\ContribuableType;
use App\Models\Role;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

test('recouvrement storage and permissions are removed', function () {
    expect(Schema::hasTable('recouvrements'))->toBeFalse();
    $this->assertDatabaseMissing('permissions', ['nom' => 'recouvrements.view']);
    $this->assertDatabaseMissing('permissions', ['nom' => 'recouvrements.create']);
});

test('municipal and finance roles receive permissions needed to load obligation references', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $municipalManager = User::create([
        'nom' => 'Responsable',
        'prenom' => 'Commune',
        'email' => 'responsable.commune@example.test',
        'password' => 'password',
        'role' => 'responsable_commune',
        'is_active' => true,
    ]);

    $financeManager = User::create([
        'nom' => 'Responsable',
        'prenom' => 'Finance',
        'email' => 'responsable.finance@example.test',
        'password' => 'password',
        'role' => 'responsable_financière',
        'is_active' => true,
    ]);

    foreach ([$municipalManager, $financeManager] as $manager) {
        expect($manager->hasPermission('affectations.view'))->toBeTrue()
            ->and($manager->hasPermission('affectations.create'))->toBeTrue();
    }
});

test('payment permissions match contributor finance and collector responsibilities', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $contributor = User::factory()->create(['role' => 'contribuables']);
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $collector = User::factory()->create(['role' => 'agent_collecteur']);

    expect($contributor->hasPermission('paiements.initiate'))->toBeTrue()
        ->and($contributor->hasPermission('paiements.view'))->toBeTrue()
        ->and($financeManager->hasPermission('paiements.view'))->toBeTrue()
        ->and($financeManager->hasPermission('paiements.verify'))->toBeTrue()
        ->and($financeManager->hasPermission('paiements.initiate'))->toBeFalse()
        ->and($collector->hasPermission('paiements.view'))->toBeTrue()
        ->and($collector->hasPermission('paiements.initiate'))->toBeFalse();
});

test('staff creation permissions restrict municipal managers and field control entry', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    $administrator = User::factory()->create(['role' => 'administrateur']);

    expect($municipalManager->hasPermission('contribuables.create'))->toBeTrue()
        ->and($financeManager->hasPermission('contribuables.create'))->toBeFalse()
        ->and($municipalManager->hasPermission('agents.create'))->toBeFalse()
        ->and($municipalManager->hasPermission('paiements.view'))->toBeTrue()
        ->and($municipalManager->hasPermission('paiements.verify'))->toBeTrue()
        ->and($municipalManager->hasPermission('controles.register'))->toBeFalse()
        ->and($financeManager->hasPermission('controles.register'))->toBeFalse()
        ->and($collector->hasPermission('controles.register'))->toBeTrue();

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/contribuables', [])
        ->assertUnprocessable();
    $this->actingAs($financeManager, 'sanctum')
        ->postJson('/api/contribuables', [])
        ->assertForbidden();
    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/contribuables', [])
        ->assertForbidden();
    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/agents', [])
        ->assertForbidden();
    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/controles', [])
        ->assertForbidden();
    $this->actingAs($financeManager, 'sanctum')
        ->postJson('/api/controles', [])
        ->assertForbidden();
});

test('contributor type reference endpoint returns a root array', function () {
    $type = ContribuableType::create([
        'nom' => 'Type référence',
        'description' => 'Type retourné par la référence publique',
    ]);

    $response = $this->getJson('/api/contribuables-types')->assertOk();

    expect($response->json())
        ->toBeArray()
        ->toHaveCount(1)
        ->and($response->json()[0]['id'])
        ->toBe($type->id)
        ->and($response->json()[0]['nom'])
        ->toBe('Type référence');
});

test('responsable commune can add a contributor type with the create permission', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson('/api/contribuables-types', [
            'nom' => 'Type communal',
            'description' => 'Type ajouté par le responsable communal',
        ])
        ->assertCreated()
        ->assertJsonPath('contribuables_type.nom', 'Type communal');

    $this->assertDatabaseHas('contribuables_types', [
        'nom' => 'Type communal',
    ]);

    $financeManager = User::factory()->create(['role' => 'responsable_financière']);

    $this->actingAs($financeManager, 'sanctum')
        ->postJson('/api/contribuables-types', [
            'nom' => 'Type non autorisé',
        ])
        ->assertForbidden();
});

test('exoneration permissions follow contributor finance and collector roles', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $contributor = User::factory()->create(['role' => 'contribuables']);
    $municipalManager = User::factory()->create(['role' => 'responsable_commune']);
    $financeManager = User::factory()->create(['role' => 'responsable_financière']);
    $collector = User::factory()->create(['role' => 'agent_collecteur']);

    expect($contributor->hasPermission('exonerations.request'))->toBeTrue()
        ->and($contributor->hasPermission('exonerations.review'))->toBeFalse()
        ->and($municipalManager->hasPermission('exonerations.review'))->toBeTrue()
        ->and($municipalManager->hasPermission('exonerations.post'))->toBeFalse()
        ->and($financeManager->hasPermission('exonerations.post'))->toBeTrue()
        ->and($financeManager->hasPermission('qr.generate'))->toBeTrue()
        ->and($financeManager->hasPermission('exonerations.review'))->toBeFalse()
        ->and($municipalManager->hasPermission('qr.generate'))->toBeTrue()
        ->and($collector->hasPermission('recouvrements.create'))->toBeFalse()
        ->and($collector->hasPermission('qr.generate'))->toBeFalse()
        ->and($contributor->hasPermission('qr.generate'))->toBeFalse()
        ->and($collector->hasPermission('exonerations.request'))->toBeFalse();
});

test('inactive users cannot access authenticated or permission-protected endpoints', function () {
    $role = Role::create([
        'nom' => 'inactive-user-test',
        'description' => 'Rôle du compte désactivé',
        'is_active' => true,
    ]);
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'taxes.view',
        'description' => 'Consulter les taxes',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $role->permissions()->attach($permissionId);
    $inactiveUser = User::create([
        'nom' => 'Utilisateur',
        'prenom' => 'Désactivé',
        'email' => 'inactive-user@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => false,
    ]);

    $this->actingAs($inactiveUser, 'sanctum')
        ->getJson('/api/user')
        ->assertForbidden()
        ->assertJsonPath('message', 'Ce compte est désactivé.');

    $this->actingAs($inactiveUser, 'sanctum')
        ->getJson('/api/taxes')
        ->assertForbidden()
        ->assertJsonPath('message', 'Ce compte est désactivé.');
});

test('users cannot exercise permissions assigned to an inactive role', function () {
    $role = Role::create([
        'nom' => 'inactive-role-test',
        'description' => 'Rôle désactivé',
        'is_active' => false,
    ]);
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'taxes.view',
        'description' => 'Consulter les taxes',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $role->permissions()->attach($permissionId);
    $user = User::create([
        'nom' => 'Utilisateur',
        'prenom' => 'Rôle inactif',
        'email' => 'inactive-role-user@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);

    expect($user->hasPermission('taxes.view'))->toBeFalse();

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/taxes')
        ->assertForbidden();
});
