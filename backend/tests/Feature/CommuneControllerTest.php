<?php

use App\Models\Commune;
use App\Models\Role;
use App\Models\User;

function communeAdministrator(): User
{
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur de test',
        'is_active' => true,
    ]);

    return User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'commune-admin@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);
}

it('creates and updates the single commune', function () {
    $admin = communeAdministrator();

    $this->getJson('/api/commune')
        ->assertOk()
        ->assertJsonPath('commune', null);

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/commune', [
            'nom' => 'Antananarivo',
            'description' => 'Commune urbaine',
        ])
        ->assertCreated()
        ->assertJsonPath('commune.id', Commune::SINGLETON_ID)
        ->assertJsonPath('commune.nom', 'Antananarivo')
        ->assertJsonPath('commune.description', 'Commune urbaine');

    $this->getJson('/api/commune')
        ->assertOk()
        ->assertJsonPath('commune.nom', 'Antananarivo');

    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/commune', [
            'nom' => 'Antananarivo Renivohitra',
            'description' => 'Description mise à jour',
        ])
        ->assertOk()
        ->assertJsonPath('commune.nom', 'Antananarivo Renivohitra');

    $this->assertDatabaseCount('communes', 1);
    $this->assertDatabaseHas('communes', [
        'id' => Commune::SINGLETON_ID,
        'nom' => 'Antananarivo Renivohitra',
        'description' => 'Description mise à jour',
    ]);
});

it('rejects adding a second commune', function () {
    $admin = communeAdministrator();

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/commune', ['nom' => 'Commune initiale'])
        ->assertCreated();

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/commune', ['nom' => 'Deuxième commune'])
        ->assertConflict()
        ->assertJsonPath('message', 'La commune est déjà enregistrée.');

    $this->assertDatabaseCount('communes', 1);
});

it('requires an administrator to create the commune', function () {
    $this->postJson('/api/commune', ['nom' => 'Commune'])
        ->assertUnauthorized();

    $this->assertDatabaseCount('communes', 0);
});

it('requires the commune name', function () {
    $admin = communeAdministrator();

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/commune', ['description' => 'Sans nom'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('nom');

    $this->assertDatabaseCount('communes', 0);
});
