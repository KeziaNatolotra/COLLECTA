<?php

use App\Models\User;

test('migration backfills references for existing staff accounts by role', function () {
    $communeOne = User::factory()->create(['role' => 'responsable_commune']);
    $communeTwo = User::factory()->create(['role' => 'responsable_commune']);
    $finance = User::factory()->create(['role' => 'responsable_financière']);
    $contributor = User::factory()->create(['role' => 'contribuables']);

    $migration = require database_path(
        'migrations/2026_11_16_162647_add_staff_references_to_users_table.php'
    );

    $migration->down();
    $migration->up();

    $this->assertDatabaseHas('users', [
        'id' => $communeOne->id,
        'reference' => 'RC-C-01',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $communeTwo->id,
        'reference' => 'RC-C-02',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $finance->id,
        'reference' => 'RF-C-01',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $contributor->id,
        'reference' => null,
    ]);
    $this->assertDatabaseHas('user_reference_sequences', [
        'role' => 'responsable_commune',
        'last_number' => 2,
    ]);
});

test('migration converts staff references to the CTL format and can roll it back', function () {
    $administrator = User::factory()->create(['role' => 'administrateur']);
    $commune = User::factory()->create(['role' => 'responsable_commune']);
    $finance = User::factory()->create(['role' => 'responsable_financière']);
    $agent = User::factory()->create(['role' => 'agent_collecteur']);

    $migration = require database_path(
        'migrations/2026_11_16_165038_update_staff_reference_format.php'
    );

    $migration->down();

    $this->assertDatabaseHas('users', [
        'id' => $administrator->id,
        'reference' => 'AD-C-01',
    ]);

    $migration->up();

    $this->assertDatabaseHas('users', [
        'id' => $administrator->id,
        'reference' => 'CTL-AD-00001',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $commune->id,
        'reference' => 'CTL-RC-00001',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $finance->id,
        'reference' => 'CTL-RF-00001',
    ]);
    $this->assertDatabaseHas('users', [
        'id' => $agent->id,
        'reference' => 'CTL-AG-00001',
    ]);
});
