<?php

use App\Models\ContribuableType;
use App\Models\User;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;

test('responsable commune sees every contributor type stored in the database', function () {
    $this->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $responsable = User::factory()->create(['role' => 'responsable_commune']);
    $otherResponsable = User::factory()->create(['role' => 'responsable_commune']);
    $administrator = User::factory()->create(['role' => 'administrateur']);

    $createdResponse = $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuables-types', [
            'nom' => 'Type du responsable',
        ])
        ->assertCreated()
        ->assertJsonPath('contribuables_type.created_by', $responsable->id)
        ->assertJsonPath('contribuables_type.description', '');

    $otherType = ContribuableType::create([
        'created_by' => $otherResponsable->id,
        'nom' => 'Type autre responsable',
        'description' => 'Créé par un autre responsable communal',
    ]);

    ContribuableType::create([
        'nom' => 'Type historique',
        'description' => 'Type créé avant le suivi du créateur',
    ]);

    $this->actingAs($responsable, 'sanctum')
        ->getJson('/api/contribuable-types')
        ->assertOk()
        ->assertJsonCount(3, 'contribuables_types')
        ->assertJsonFragment([
            'id' => $createdResponse->json('contribuables_type.id'),
        ])
        ->assertJsonFragment(['id' => $otherType->id])
        ->assertJsonFragment(['nom' => 'Type historique']);

    $this->actingAs($administrator, 'sanctum')
        ->getJson('/api/contribuable-types')
        ->assertOk()
        ->assertJsonCount(3, 'contribuables_types')
        ->assertJsonFragment(['id' => $otherType->id]);
});
