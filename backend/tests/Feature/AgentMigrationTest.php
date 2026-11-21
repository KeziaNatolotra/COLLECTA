<?php

use App\Models\Agent;
use App\Models\Controle;
use App\Models\User;
use App\Models\Zone;

test('agent migration preserves existing zone assignments and controls', function () {
    $agentUser = User::factory()->create(['role' => 'agent_collecteur']);
    $taxpayer = User::factory()->create(['role' => 'contribuables']);
    $zone = Zone::create(['nom' => 'Zone reprise migration']);
    $agentUser->agent->zonesAssignees()->attach($zone->id);

    $control = Controle::create([
        'client_operation_id' => 'f8ca4592-a6da-4c25-a6f9-47fa72383001',
        'agent_id' => $agentUser->agent->id,
        'contribuable_id' => $taxpayer->id,
        'qr_code' => 'QR-MIGRATION-TEST',
        'statut' => 'conforme',
        'effectue_at' => now(),
    ]);

    $migration = require database_path(
        'migrations/2026_10_14_100141_create_agents_table_and_repoint_agent_relations.php'
    );

    $migration->down();

    $this->assertDatabaseHas('agent_zones', [
        'agent_id' => $agentUser->id,
        'zone_id' => $zone->id,
    ]);
    $this->assertDatabaseHas('controles', [
        'id' => $control->id,
        'agent_id' => $agentUser->id,
    ]);

    $migration->up();
    $migratedAgent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();

    $this->assertDatabaseHas('agent_zones', [
        'agent_id' => $migratedAgent->id,
        'zone_id' => $zone->id,
    ]);
    $this->assertDatabaseHas('controles', [
        'id' => $control->id,
        'agent_id' => $migratedAgent->id,
    ]);
});
