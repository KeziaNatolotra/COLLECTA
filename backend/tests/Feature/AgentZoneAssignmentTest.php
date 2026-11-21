<?php

use App\Models\Agent;
use App\Models\Role;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Support\Facades\DB;

function agentZoneAssignmentAdmin(): User
{
    $role = Role::create([
        'nom' => 'agent-zone-assignment-admin',
        'description' => 'Administrateur de test des zones agent',
        'is_active' => true,
    ]);
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'agents.assign_zone',
        'description' => 'Affecter les zones aux agents',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $role->permissions()->attach($permissionId);

    return User::factory()->create(['role' => $role->nom]);
}

test('administrators can remove all zones assigned to an agent', function () {
    $administrator = agentZoneAssignmentAdmin();
    $agentUser = User::factory()->create(['role' => 'agent_collecteur']);
    $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();
    $zone = Zone::create(['nom' => 'Zone A']);
    $agent->zonesAssignees()->attach($zone->id);

    $this->actingAs($administrator, 'sanctum')
        ->putJson("/api/agents/{$agent->id}/zones", ['zone_ids' => []])
        ->assertOk()
        ->assertJsonPath('zones', []);

    $this->assertDatabaseMissing('agent_zones', [
        'agent_id' => $agent->id,
        'zone_id' => $zone->id,
    ]);
});

test('agent zone updates still require the zone_ids field', function () {
    $administrator = agentZoneAssignmentAdmin();
    $agentUser = User::factory()->create(['role' => 'agent_collecteur']);
    $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();

    $this->actingAs($administrator, 'sanctum')
        ->putJson("/api/agents/{$agent->id}/zones", [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('zone_ids');
});
