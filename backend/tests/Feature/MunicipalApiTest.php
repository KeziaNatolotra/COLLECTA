Z<?php

use App\Models\Agent;
use App\Models\Contribuable;
use App\Models\ContribuableType;
use App\Models\Controle;
use App\Models\Fokontany;
use App\Models\Marche;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\Periodicite;
use App\Models\QrCode;
use App\Models\Role;
use App\Models\Taxe;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

function municipalUserWithPermissions(array $permissions, string $roleName = 'municipal-test-role'): User
{
    $role = Role::create([
        'nom' => $roleName,
        'description' => 'Rôle de test municipal',
        'is_active' => true,
    ]);

    $permissionIds = collect($permissions)->map(fn (string $permission) => DB::table('permissions')->insertGetId([
        'nom' => $permission,
        'description' => $permission,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]));
    $role->permissions()->attach($permissionIds);

    return User::create([
        'nom' => 'Andry',
        'prenom' => 'Test',
        'email' => 'municipal@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);
}

test('agent creation stores a dedicated profile linked to its user account', function () {
    $manager = municipalUserWithPermissions(['agents.create']);

    $response = $this->actingAs($manager, 'sanctum')
        ->postJson('/api/agents', [
            'nom' => 'Rasoanaivo',
            'prenom' => 'Mamy',
            'email' => 'mamy.agent@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
        ]);

    $response->assertCreated()
        ->assertJsonPath('agent.nom', 'Rasoanaivo')
        ->assertJsonPath('agent.prenom', 'Mamy')
        ->assertJsonPath('agent.email', 'mamy.agent@example.test')
        ->assertJsonPath('agent.reference', 'CTL-AG-00001');

    $agent = Agent::query()
        ->where('user_id', $response->json('agent.user_id'))
        ->firstOrFail();

    $this->assertModelExists($agent);
    $this->assertDatabaseHas('users', [
        'id' => $agent->user_id,
        'role' => 'agent_collecteur',
        'email' => 'mamy.agent@example.test',
        'reference' => 'CTL-AG-00001',
    ]);
});

test('agent activity returns its controls and collections without other agents records', function () {
    $manager = municipalUserWithPermissions(['agents.view']);
    $agentUser = User::create([
        'nom' => 'Agent',
        'prenom' => 'Activité',
        'email' => 'activity-agent@example.test',
        'password' => 'password',
        'role' => 'agent_collecteur',
        'is_active' => true,
    ]);
    $agent = Agent::query()->where('user_id', $agentUser->id)->firstOrFail();
    $otherAgentUser = User::create([
        'nom' => 'Autre',
        'prenom' => 'Agent',
        'email' => 'other-activity-agent@example.test',
        'password' => 'password',
        'role' => 'agent_collecteur',
        'is_active' => true,
    ]);
    $otherAgent = Agent::query()->where('user_id', $otherAgentUser->id)->firstOrFail();
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Client',
        'email' => 'activity-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'raison_sociale' => 'Épicerie du centre',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'agent-activity-period',
        'libelle' => 'Mensuelle activité',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'AGENT-ACTIVITY-TAX',
        'libelle' => 'Taxe activité',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 100,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $obligation = Obligation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-01-01',
        'periode_fin' => '2026-01-31',
        'date_echeance' => '2026-01-31',
        'montant_du' => 100,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);

    Controle::create([
        'client_operation_id' => '00000000-0000-4000-8000-000000000001',
        'agent_id' => $agent->id,
        'contribuable_id' => $taxpayer->id,
        'qr_code' => 'AGENT-ACTIVITY-CODE',
        'statut' => 'conforme',
        'observation' => 'Contrôle effectué',
        'effectue_at' => '2026-01-03 10:00:00',
    ]);
    Controle::create([
        'client_operation_id' => '00000000-0000-4000-8000-000000000002',
        'agent_id' => $otherAgent->id,
        'contribuable_id' => $taxpayer->id,
        'qr_code' => 'OTHER-AGENT-ACTIVITY-CODE',
        'statut' => 'conforme',
        'effectue_at' => '2026-01-05 10:00:00',
    ]);
    $collection = Paiement::create([
        'obligation_id' => $obligation->id,
        'initiateur_id' => $agentUser->id,
        'montant' => 75,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);
    DB::table('paiements')->where('id', $collection->id)->update([
        'created_at' => '2026-01-04 10:00:00',
    ]);
    Paiement::create([
        'obligation_id' => $obligation->id,
        'initiateur_id' => $otherAgentUser->id,
        'montant' => 25,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);

    $this->actingAs($manager, 'sanctum')
        ->getJson("/api/agents/{$agent->id}/activity")
        ->assertOk()
        ->assertJsonCount(2, 'activities')
        ->assertJsonPath('activities.0.type', 'collecte')
        ->assertJsonPath('activities.0.description', 'Taxe activité')
        ->assertJsonPath('activities.0.contribuable.raison_sociale', 'Épicerie du centre')
        ->assertJsonPath('activities.1.type', 'controle')
        ->assertJsonPath('activities.1.description', 'Contrôle effectué')
        ->assertJsonPath('summary.total_activities', 2)
        ->assertJsonPath('summary.collectes', 1)
        ->assertJsonPath('summary.controles', 1)
        ->assertJsonPath('pagination.has_more_pages', false);
});

test('profile and notification preference APIs persist changes', function () {
    $user = municipalUserWithPermissions([
        'profile.view',
        'profile.edit',
        'notifications.configure',
    ]);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/profile')
        ->assertOk()
        ->assertJsonPath('user.email', 'municipal@example.test');

    $this->actingAs($user, 'sanctum')
        ->putJson('/api/profile', ['nom' => 'Rabe'])
        ->assertOk()
        ->assertJsonPath('user.nom', 'Rabe');

    $this->actingAs($user, 'sanctum')
        ->putJson('/api/notifications/settings', [
            'preferences' => [
                'upcoming_due' => false,
                'overdue' => true,
                'sync_result' => false,
            ],
        ])
        ->assertOk()
        ->assertJsonPath('preferences.upcoming_due', false)
        ->assertJsonPath('preferences.sync_result', false);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/notifications/settings')
        ->assertOk()
        ->assertJsonPath('preferences.overdue', true);

    $this->assertDatabaseHas('audit_logs', [
        'actor_id' => $user->id,
        'action' => 'profile.updated',
    ]);
});

test('emplacement API creates and lists records with municipal permissions', function () {
    $user = municipalUserWithPermissions([
        'emplacements.create',
        'emplacements.view',
    ]);
    $zone = Zone::create(['nom' => 'Zone centrale']);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/emplacements', [
            'code' => 'EMPL-001',
            'libelle' => 'Kiosque principal',
            'type' => 'kiosque',
            'zone_id' => $zone->id,
        ])
        ->assertCreated()
        ->assertJsonPath('emplacement.code', 'EMPL-001')
        ->assertJsonPath('emplacement.zone.nom', 'Zone centrale');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/emplacements')
        ->assertOk()
        ->assertJsonCount(1);
});

test('report endpoints require permission and expose available reports', function () {
    $user = municipalUserWithPermissions(['rapports.view']);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports')
        ->assertOk()
        ->assertJsonFragment(['id' => 'revenues'])
        ->assertJsonFragment(['id' => 'obligations']);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/unknown')
        ->assertNotFound();
});

test('revenue reports filter the selected period and expose tax budgets and creation dates', function () {
    $user = municipalUserWithPermissions(['rapports.view']);
    $periodicite = Periodicite::create([
        'code' => 'revenue-report-period',
        'libelle' => 'Mensuelle recettes',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'REVENUE-REPORT-TAX',
        'libelle' => 'Taxe du rapport',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 100,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2020-01-01',
        'is_active' => true,
    ]);
    DB::table('taxes')->where('id', $taxe->id)->update([
        'created_at' => '2020-02-03 04:05:06',
    ]);

    $contribuable = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Recette',
        'email' => 'revenue-report-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $obligation = Obligation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $contribuable->id,
        'periode_debut' => '2026-11-01',
        'periode_fin' => '2026-11-30',
        'date_echeance' => '2026-11-30',
        'montant_du' => 100,
        'montant_paye' => 25,
        'statut' => 'partiellement_payee',
    ]);
    DB::table('obligations')->where('id', $obligation->id)->update([
        'created_at' => '2026-11-23 09:00:00',
    ]);
    $payment = Paiement::create([
        'obligation_id' => $obligation->id,
        'initiateur_id' => $user->id,
        'montant' => 25,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);
    DB::table('paiements')->where('id', $payment->id)->update([
        'created_at' => '2026-11-23 10:00:00',
    ]);

    foreach ([
        ['periode' => ['2026-10-01', '2026-10-31'], 'cree_le' => '2026-11-02 09:00:00', 'montant' => 40, 'encaisse' => 10],
        ['periode' => ['2025-11-01', '2025-11-30'], 'cree_le' => '2025-11-23 09:00:00', 'montant' => 30, 'encaisse' => 5],
    ] as $historique) {
        $obligationHistorique = Obligation::create([
            'taxe_id' => $taxe->id,
            'contribuable_id' => $contribuable->id,
            'periode_debut' => $historique['periode'][0],
            'periode_fin' => $historique['periode'][1],
            'date_echeance' => $historique['periode'][1],
            'montant_du' => $historique['montant'],
            'montant_paye' => $historique['encaisse'],
            'statut' => 'partiellement_payee',
        ]);
        DB::table('obligations')->where('id', $obligationHistorique->id)->update([
            'created_at' => $historique['cree_le'],
        ]);
        $paiementHistorique = Paiement::create([
            'obligation_id' => $obligationHistorique->id,
            'initiateur_id' => $user->id,
            'montant' => $historique['encaisse'],
            'moyen' => 'mobile_money',
            'statut' => 'succes',
        ]);
        DB::table('paiements')->where('id', $paiementHistorique->id)->update([
            'created_at' => $historique['cree_le'],
        ]);
    }

    $obligationDateOnly = Obligation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $contribuable->id,
        'periode_debut' => '2026-11-23',
        'periode_fin' => '2026-11-23',
        'date_echeance' => '2026-11-23',
        'montant_du' => 10,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);
    DB::table('obligations')->where('id', $obligationDateOnly->id)->update([
        'created_at' => '2024-01-01 09:00:00',
    ]);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/revenues?period=day&date=2026-11-23')
        ->assertOk()
        ->assertJsonPath('data.0.code', 'REVENUE-REPORT-TAX')
        ->assertJsonPath('data.0.budget_previsionnel', '100.00')
        ->assertJsonPath('data.0.recettes_encaissees', '25.00');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/revenues?period=month&date=2026-11-15')
        ->assertOk()
        ->assertJsonPath('data.0.budget_previsionnel', '140.00')
        ->assertJsonPath('data.0.recettes_encaissees', '35.00');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/revenues?period=year&date=2026-01-01')
        ->assertOk()
        ->assertJsonPath('data.0.budget_previsionnel', '140.00')
        ->assertJsonPath('data.0.recettes_encaissees', '35.00');

    $obligationsResponse = $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/obligations?period=day&date=2026-11-23');
    $obligationsResponse
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.montant_du', '10.00');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/taxes')
        ->assertOk()
        ->assertJsonPath('data.0.created_at', '2020-02-03 04:05:06')
        ->assertJsonPath('data.0.budget_previsionnel', '180.00')
        ->assertJsonPath('data.0.recettes_encaissees', '40.00');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/reports/revenues?period=day&date=23-11-2026')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('date');
});

test('tax changes are recorded and returned by the tax history API', function () {
    $user = municipalUserWithPermissions(['taxes.create', 'taxes.view']);
    $periodicite = Periodicite::create([
        'code' => 'tax-history-test',
        'libelle' => 'Mensuelle test',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $created = $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-HISTORY-1',
            'libelle' => 'Taxe historique',
            'nature' => 'taxe',
            'type_montant' => 'fixe',
            'montant_fixe' => 1000,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
        ])
        ->assertCreated()
        ->assertJsonPath('libelle', 'Taxe historique');

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/taxes/'.$created->json('id').'/history')
        ->assertOk()
        ->assertJsonPath('data.0.action', 'taxe.created');
});

test('tax creation does not require period or contributor configuration', function () {
    $user = municipalUserWithPermissions(['taxes.create']);

    $response = $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAXE-SIMPLE-CREATE',
            'libelle' => 'He tra trano',
            'nature' => 'taxe',
            'type_montant' => 'fixe',
            'montant_fixe' => 10000,
        ])
        ->assertCreated()
        ->assertJsonPath('code', 'CTL-TAX-TAXE-SIMPLE-CREATE')
        ->assertJsonPath('libelle', 'He tra trano')
        ->assertJsonPath('periodicite_id', null)
        ->assertJsonPath('date_debut', null);

    $this->assertNotNull($response->json('created_at'));
    $this->assertDatabaseHas('taxes', [
        'code' => 'CTL-TAX-TAXE-SIMPLE-CREATE',
        'periodicite_id' => null,
        'date_debut' => null,
    ]);
});

test('affectation creation stores schedule and targeting filters', function () {
    $user = municipalUserWithPermissions(['affectations.create']);
    $periodicite = Periodicite::create([
        'code' => 'affectation-api-monthly',
        'libelle' => 'Mensuelle affectation API',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $zone = Zone::create(['nom' => 'Zone affectation API']);
    $taxe = Taxe::create([
        'code' => 'TAXE-AFFECTATION-API',
        'libelle' => 'Taxe affectation API',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 10000,
        'is_active' => true,
    ]);

    $response = $this->actingAs($user, 'sanctum')
        ->postJson('/api/affectations', [
            'taxe_id' => $taxe->id,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
            'delai_paiement_jours' => 3,
            'zone_id' => $zone->id,
            'is_active' => false,
        ])
        ->assertCreated()
        ->assertJsonPath('periodicite.id', $periodicite->id)
        ->assertJsonPath('zone_reference.id', $zone->id)
        ->assertJsonPath('contribuable_id', null)
        ->assertJsonPath('is_active', false);

    $this->assertDatabaseHas('affectations', [
        'id' => $response->json('id'),
        'taxe_id' => $taxe->id,
        'contribuable_id' => null,
        'periodicite_id' => $periodicite->id,
        'delai_paiement_jours' => 3,
        'zone_id' => $zone->id,
        'is_active' => false,
    ]);
});

test('tax creation accepts multiple calculation parameters without introducing a new calculation mode', function () {
    $user = municipalUserWithPermissions(['taxes.create']);

    $response = $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-MULTI-PARAM-API',
            'libelle' => 'Taxe surface et occupation',
            'nature' => 'redevance',
            'type_montant' => 'regle',
            'parametres_calcul' => ['surface', 'jour_stand'],
            'tarif_unitaire' => 125,
        ])
        ->assertCreated()
        ->assertJsonPath('type_montant', 'regle')
        ->assertJsonPath('parametres_calcul.0', 'surface')
        ->assertJsonPath('parametres_calcul.1', 'jour_stand')
        ->assertJsonPath('base_calcul', null)
        ->assertJsonPath('regle_calcul', 'surface * jour_stand * tarif_unitaire');

    $this->assertDatabaseHas('taxes', [
        'id' => $response->json('id'),
        'parametres_calcul' => json_encode(['surface', 'jour_stand']),
        'tarif_unitaire' => 125,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-PERCENTAGE-OVER-100',
            'libelle' => 'Taux invalide',
            'nature' => 'taxe',
            'type_montant' => 'regle',
            'parametres_calcul' => ['pourcentage'],
            'tarif_unitaire' => 101,
            'date_debut' => '2026-01-01',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('tarif_unitaire');

    $this->postJson('/api/taxes', [
        'code' => 'TAX-MULTI-PARAM-DUP',
        'libelle' => 'Paramètres dupliqués',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['surface', 'surface'],
        'tarif_unitaire' => 125,
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('parametres_calcul.1');
});

test('tax creation stores its calculation base and unit rate', function () {
    $user = municipalUserWithPermissions(['taxes.create']);
    $periodicite = Periodicite::create([
        'code' => 'tax-calculation-test',
        'libelle' => 'Mensuelle calcul',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $response = $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-SURFACE-API',
            'libelle' => 'Taxe par surface API',
            'nature' => 'taxe',
            'type_montant' => 'regle',
            'base_calcul' => 'surface',
            'tarif_unitaire' => 2000,
            'regle_calcul' => 'surface * tarif_unitaire',
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
        ]);

    $response->assertCreated()
        ->assertJsonPath('base_calcul', 'surface')
        ->assertJsonPath('tarif_unitaire', '2000.00')
        ->assertJsonPath('regle_calcul', 'surface * tarif_unitaire');

    $this->assertDatabaseHas('taxes', [
        'code' => 'CTL-TAX-SURFACE-API',
        'base_calcul' => 'surface',
        'tarif_unitaire' => 2000,
        'regle_calcul' => 'surface * tarif_unitaire',
    ]);
});

test('tax creation accepts the enum value for daily stand calculation', function () {
    $user = municipalUserWithPermissions(['taxes.create']);
    $periodicite = Periodicite::create([
        'code' => 'tax-daily-stand-api-test',
        'libelle' => 'Mensuelle stand API',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-DAILY-STAND-API',
            'libelle' => 'Taxe journalière stand API',
            'nature' => 'redevance',
            'type_montant' => 'regle',
            'base_calcul' => 'jour_stand',
            'tarif_unitaire' => 100,
            'regle_calcul' => 'jour_stand * tarif_unitaire',
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
        ])
        ->assertCreated()
        ->assertJsonPath('base_calcul', 'jour_stand')
        ->assertJsonPath('tarif_unitaire', '100.00')
        ->assertJsonPath('regle_calcul', 'jour_stand * tarif_unitaire');

    $this->assertDatabaseHas('taxes', [
        'code' => 'CTL-TAX-DAILY-STAND-API',
        'base_calcul' => 'jour_stand',
        'tarif_unitaire' => 100,
    ]);
});

test('tax updates change the calculation base and unit rate', function () {
    $user = municipalUserWithPermissions(['taxes.edit']);
    $periodicite = Periodicite::create([
        'code' => 'tax-update-calculation-test',
        'libelle' => 'Mensuelle modification',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-UPDATE-CALC',
        'libelle' => 'Taxe à modifier',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'regle_calcul' => 'surface * tarif_unitaire',
        'base_calcul' => 'surface',
        'tarif_unitaire' => 1000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->putJson('/api/taxes/'.$taxe->id, [
            'code' => $taxe->code,
            'libelle' => $taxe->libelle,
            'nature' => 'taxe',
            'type_montant' => 'regle',
            'base_calcul' => 'nombre_unites',
            'tarif_unitaire' => 3500,
            'regle_calcul' => 'untrusted text ignored by the calculator',
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
            'delai_paiement_jours' => 0,
            'penalite_type' => 'aucune',
            'penalite_valeur' => 0,
            'is_active' => true,
        ])
        ->assertOk()
        ->assertJsonPath('base_calcul', 'nombre_unites')
        ->assertJsonPath('tarif_unitaire', '3500.00')
        ->assertJsonPath('regle_calcul', 'nombre_unites * tarif_unitaire');

    $this->assertDatabaseHas('taxes', [
        'id' => $taxe->id,
        'base_calcul' => 'nombre_unites',
        'tarif_unitaire' => 3500,
        'regle_calcul' => 'nombre_unites * tarif_unitaire',
    ]);
});

test('daily stand affectations do not ask for calculation parameters or rates', function () {
    $user = municipalUserWithPermissions([
        'affectations.create',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'daily-stand-affectation-test',
        'libelle' => 'Période stand',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-AFFECTATION-JOUR',
        'libelle' => 'Taxe journalière stand',
        'nature' => 'redevance',
        'type_montant' => 'regle',
        'regle_calcul' => 'jour_stand * tarif_unitaire',
        'base_calcul' => 'jour_stand',
        'tarif_unitaire' => 100,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $contributor = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Stand',
        'email' => 'daily-stand-assignment@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/affectations', [
            'taxe_id' => $taxe->id,
            'contribuable_id' => $contributor->id,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-10-01',
        ])
        ->assertCreated()
        ->assertJsonPath('taxe_id', $taxe->id)
        ->assertJsonPath('periodicite_id', $periodicite->id);

    $this->assertDatabaseHas('affectations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $contributor->id,
        'periodicite_id' => $periodicite->id,
        'nombre_jours' => null,
    ]);
});

test('percentage taxes require an affectation reference price and calculate the obligation from it', function () {
    $user = municipalUserWithPermissions([
        'taxes.create',
        'affectations.create',
        'obligations.generate',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'percentage-tax-monthly-test',
        'libelle' => 'Mensuelle pourcentage',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-PERCENTAGE-MIXED',
            'libelle' => 'Taxe pourcentage invalide',
            'nature' => 'taxe',
            'type_montant' => 'regle',
            'parametres_calcul' => ['pourcentage', 'surface'],
            'tarif_unitaire' => 5,
            'date_debut' => '2026-01-01',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('parametres_calcul');

    $taxeResponse = $this->postJson('/api/taxes', [
        'code' => 'TAX-PERCENTAGE-PRICE',
        'libelle' => 'Taxe sur prix de référence',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['pourcentage'],
        'tarif_unitaire' => 5,
        'date_debut' => '2026-01-01',
    ]);

    $taxeResponse->assertCreated()
        ->assertJsonPath('parametres_calcul.0', 'pourcentage')
        ->assertJsonPath('tarif_unitaire', '5.00')
        ->assertJsonPath('regle_calcul', 'prix_reference * tarif_unitaire / 100');
    $taxeId = $taxeResponse->json('id');

    $this->postJson('/api/affectations', [
        'taxe_id' => $taxeId,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('prix_reference');

    $affectationResponse = $this->postJson('/api/affectations', [
        'taxe_id' => $taxeId,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'prix_reference' => 150000,
    ]);

    $affectationResponse->assertCreated()
        ->assertJsonPath('prix_reference', '150000.00');
    $affectationId = $affectationResponse->json('id');

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Pourcentage',
        'email' => 'percentage-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-PERCENTAGE-TAXPAYER',
        'statut' => 'actif',
    ]);
    $this->travelTo(now()->setDate(2026, 10, 12));

    $obligationResponse = $this->postJson('/api/obligations', [
        'contribuable_id' => $taxpayer->id,
        'affectation_id' => $affectationId,
        'date_echeance' => '2026-10-31',
    ]);

    $obligationResponse->assertCreated()
        ->assertJsonPath('montant_du', '7500.00')
        ->assertJsonPath('configuration_calcul.taux_pourcentage', '5.00')
        ->assertJsonPath('configuration_calcul.prix_reference', '150000.00')
        ->assertJsonPath('configuration_calcul.montant_calcule', '7500.00');
    $this->assertDatabaseHas('obligations', [
        'id' => $obligationResponse->json('id'),
        'montant_du' => 7500,
    ]);
});

test('tax targeting fields persist actual municipal reference IDs', function () {
    $user = municipalUserWithPermissions(['taxes.create']);
    $periodicite = Periodicite::create([
        'code' => 'tax-target-periodicite',
        'libelle' => 'Mensuelle cible',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $type = ContribuableType::create([
        'nom' => 'Commerçant',
        'description' => 'Type utilisé pour le test',
    ]);
    $zone = Zone::create(['nom' => 'Zone Nord']);
    $marche = Marche::create(['nom' => 'Marché Central']);
    $fokontany = Fokontany::create(['nom' => 'Fokontany A']);

    $response = $this->actingAs($user, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-TARGET-REFS',
            'libelle' => 'Taxe ciblée par référentiels',
            'nature' => 'taxe',
            'type_montant' => 'fixe',
            'montant_fixe' => 5000,
            'periodicite_id' => $periodicite->id,
            'contribuables_type_id' => $type->id,
            'zone_id' => $zone->id,
            'marche_id' => $marche->id,
            'fokontany_id' => $fokontany->id,
            'date_debut' => '2026-01-01',
        ]);

    $response->assertCreated()
        ->assertJsonPath('contribuables_type_id', $type->id)
        ->assertJsonPath('zone_id', $zone->id)
        ->assertJsonPath('marche_id', $marche->id)
        ->assertJsonPath('fokontany_id', $fokontany->id)
        ->assertJsonPath('zone_reference.nom', 'Zone Nord')
        ->assertJsonPath('marche_reference.nom', 'Marché Central');

    $this->assertDatabaseHas('taxes', [
        'code' => 'CTL-TAX-TARGET-REFS',
        'contribuables_type_id' => $type->id,
        'zone_id' => $zone->id,
        'marche_id' => $marche->id,
        'fokontany_id' => $fokontany->id,
    ]);
});

test('assigned collectors can persist every control result while invalid results are rejected', function () {
    $collector = municipalUserWithPermissions(['controles.register'], 'agent_collecteur');
    $zone = Zone::create(['nom' => 'Zone des contrôles']);
    $collector->agent->zonesAssignees()->attach($zone->id);

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Lova',
        'email' => 'control-results-owner@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $profile = Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-CONTROL-RESULTS',
        'zone_id' => $zone->id,
        'statut' => 'actif',
    ]);
    QrCode::create([
        'contribuable_id' => $profile->id,
        'code' => 'QR-CONTROL-RESULTS',
        'is_active' => true,
        'genere_at' => now(),
    ]);

    $statuses = [
        'conforme',
        'paiement_a_effectuer',
        'retard',
        'non_identifie',
        'anomalie',
    ];

    foreach ($statuses as $index => $status) {
        $operation = [
            'client_operation_id' => sprintf('10000000-0000-4000-8000-%012d', $index + 1),
            'qr_code' => 'QR-CONTROL-RESULTS',
            'statut' => $status,
            'observation' => 'Observation de contrôle',
            'effectue_at' => now()->toIso8601String(),
        ];

        $this->actingAs($collector, 'sanctum')
            ->postJson('/api/controles', $operation)
            ->assertCreated()
            ->assertJsonPath('controle.statut', $status);

        $this->assertDatabaseHas('controles', [
            'client_operation_id' => $operation['client_operation_id'],
            'statut' => $status,
            'observation' => 'Observation de contrôle',
        ]);
    }

    $this->actingAs($collector, 'sanctum')
        ->postJson('/api/controles', [
            'client_operation_id' => '20000000-0000-4000-8000-000000000001',
            'qr_code' => 'QR-CONTROL-RESULTS',
            'statut' => 'resultat_inconnu',
            'effectue_at' => now()->toIso8601String(),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('statut');

    $this->assertDatabaseCount('controles', count($statuses));
});

test('offline control sync is idempotent and limited to agent zones', function () {
    User::factory()->create(['role' => 'contribuables']);
    $agent = municipalUserWithPermissions(['offline.sync'], 'agent_collecteur');
    $assignedZone = Zone::create(['nom' => 'Zone affectée']);
    $otherZone = Zone::create(['nom' => 'Zone non affectée']);
    $agent->agent->zonesAssignees()->attach($assignedZone->id);

    $taxpayers = collect([
        ['email' => 'in-zone@example.test', 'reference' => 'CLT-IN-ZONE', 'code' => 'QR-IN-ZONE', 'zone_id' => $assignedZone->id],
        ['email' => 'out-zone@example.test', 'reference' => 'CLT-OUT-ZONE', 'code' => 'QR-OUT-ZONE', 'zone_id' => $otherZone->id],
    ])->map(function (array $data): User {
        $user = User::create([
            'nom' => 'Contribuable',
            'prenom' => 'Test',
            'email' => $data['email'],
            'password' => 'password',
            'role' => 'contribuables',
            'is_active' => true,
        ]);
        $profile = Contribuable::create([
            'user_id' => $user->id,
            'reference' => $data['reference'],
            'zone_id' => $data['zone_id'],
            'statut' => 'actif',
        ]);
        QrCode::create([
            'contribuable_id' => $profile->id,
            'code' => $data['code'],
            'is_active' => true,
            'genere_at' => now(),
        ]);

        return $user;
    });

    $operation = [
        'client_operation_id' => '7b3f443c-12df-4c0c-b3dd-23ee7c0957fd',
        'qr_code' => 'QR-IN-ZONE',
        'statut' => 'conforme',
        'effectue_at' => now()->toIso8601String(),
    ];

    $this->actingAs($agent, 'sanctum')
        ->postJson('/api/sync', [
            'operations' => [
                $operation,
                $operation,
                [...$operation, 'client_operation_id' => '8c5d443c-12df-4c0c-b3dd-23ee7c0957fd', 'qr_code' => 'QR-OUT-ZONE'],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('results.0.status', 'synchronized')
        ->assertJsonPath('results.1.status', 'duplicate')
        ->assertJsonPath('results.2.status', 'conflict');

    $this->assertDatabaseCount('controles', 1);
    expect($agent->agent->id)->not->toBe($agent->id);
    $this->assertDatabaseHas('controles', [
        'agent_id' => $agent->agent->id,
        'client_operation_id' => $operation['client_operation_id'],
    ]);
    $this->assertDatabaseCount('notifications', 1);
});

test('mobile offline data includes assigned taxpayers with reports and payments without exposing QR codes', function () {
    $agent = municipalUserWithPermissions(['offline.sync'], 'agent_collecteur');
    $assignedZone = Zone::create(['nom' => 'Zone mobile affectée']);
    $otherZone = Zone::create(['nom' => 'Zone mobile non affectée']);
    $agent->agent->zonesAssignees()->attach($assignedZone->id);

    $taxpayers = [];
    collect([
        ['email' => 'mobile-in-zone@example.test', 'reference' => 'CLT-MOBILE-IN', 'code' => 'QR-MOBILE-IN', 'zone_id' => $assignedZone->id, 'qr_active' => true],
        ['email' => 'mobile-out-zone@example.test', 'reference' => 'CLT-MOBILE-OUT', 'code' => 'QR-MOBILE-OUT', 'zone_id' => $otherZone->id, 'qr_active' => true],
        ['email' => 'mobile-inactive-qr@example.test', 'reference' => 'CLT-MOBILE-INACTIVE', 'code' => 'QR-MOBILE-INACTIVE', 'zone_id' => $assignedZone->id, 'qr_active' => false],
        ['email' => 'mobile-no-qr@example.test', 'reference' => 'CLT-MOBILE-NO-QR', 'code' => null, 'zone_id' => $assignedZone->id, 'qr_active' => false],
    ])->each(function (array $data) use (&$taxpayers): void {
        $user = User::create([
            'nom' => 'Contribuable',
            'prenom' => 'Mobile',
            'email' => $data['email'],
            'password' => 'password',
            'role' => 'contribuables',
            'is_active' => true,
        ]);
        $taxpayers[$data['email']] = $user;
        $profile = Contribuable::create([
            'user_id' => $user->id,
            'reference' => $data['reference'],
            'zone_id' => $data['zone_id'],
            'statut' => 'actif',
        ]);
        if ($data['code'] !== null) {
            QrCode::create([
                'contribuable_id' => $profile->id,
                'code' => $data['code'],
                'is_active' => $data['qr_active'],
                'genere_at' => now(),
            ]);
        }
    });

    $taxpayer = $taxpayers['mobile-in-zone@example.test'];
    $periodicite = Periodicite::create([
        'code' => 'mobile-offline-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'MOBILE-OFFLINE-TAX',
        'libelle' => 'Taxe mobile',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 3,
        'penalite_type' => 'fixe',
        'penalite_valeur' => 250,
        'is_active' => true,
    ]);
    $obligation = Obligation::create([
        'contribuable_id' => $taxpayer->id,
        'taxe_id' => $taxe->id,
        'periode_debut' => '2026-01-01',
        'periode_fin' => '2026-01-31',
        'date_echeance' => '2026-02-03',
        'montant_du' => 1000,
        'montant_paye' => 0,
        'montant_exonere' => 0,
        'statut' => 'en_retard',
    ]);
    Paiement::create([
        'obligation_id' => $obligation->id,
        'initiateur_id' => $agent->id,
        'montant' => 1000,
        'moyen' => 'especes',
        'statut' => 'pending',
    ]);
    Controle::create([
        'client_operation_id' => (string) Str::uuid(),
        'agent_id' => $agent->agent->id,
        'contribuable_id' => $taxpayer->id,
        'qr_code' => 'QR-MOBILE-IN',
        'statut' => 'retard',
        'observation' => 'Situation en retard',
        'effectue_at' => now(),
    ]);

    $token = $agent->createToken('mobile')->plainTextToken;
    $this->withHeader('Authorization', 'Bearer '.$token)
        ->getJson('/api/mobile/donnees-hors-ligne')
        ->assertOk()
        ->assertJsonPath('zones.0.nom', $assignedZone->nom)
        ->assertJsonCount(3, 'contribuables')
        ->assertJsonPath('contribuables.0.code', 'QR-MOBILE-IN')
        ->assertJsonPath('contribuables.0.fiche.valide', true)
        ->assertJsonPath('contribuables.0.fiche.contribuable.reference', 'CLT-MOBILE-IN')
        ->assertJsonPath('contribuables.0.fiche.obligations.0.date_echeance', '2026-02-03')
        ->assertJsonPath('contribuables.0.fiche.obligations.0.penalite_type', 'fixe')
        ->assertJsonPath('contribuables.0.fiche.obligations.0.penalite_valeur', '250.00')
        ->assertJsonPath('contribuables.2.code', null)
        ->assertJsonCount(1, 'taxes')
        ->assertJsonPath('taxes.0.penalite_valeur', '250.00')
        ->assertJsonPath('controles.0.statut', 'retard')
        ->assertJsonPath('controles.0.contribuable.contribuable.reference', 'CLT-MOBILE-IN')
        ->assertJsonMissingPath('controles.0.qr_code')
        ->assertJsonPath('paiements.0.montant', '1000.00')
        ->assertJsonPath('paiements.0.obligation.taxe.libelle', 'Taxe mobile')
        ->assertJsonPath('paiements.0.obligation.contribuable.contribuable.reference', 'CLT-MOBILE-IN')
        ->assertJsonStructure(['synchronise_at']);
});

test('taxpayers can only list their own QR codes', function () {
    $taxpayer = municipalUserWithPermissions(['qr.view'], 'contribuables');
    $otherTaxpayer = User::create([
        'nom' => 'Autre',
        'prenom' => 'Contribuable',
        'email' => 'qr-other-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $ownProfile = Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-QR-OWNER',
        'statut' => 'actif',
    ]);
    $otherProfile = Contribuable::create([
        'user_id' => $otherTaxpayer->id,
        'reference' => 'CLT-QR-OTHER',
        'statut' => 'actif',
    ]);
    $ownQr = QrCode::create([
        'contribuable_id' => $ownProfile->id,
        'code' => 'QR-OWNER-ONLY',
        'is_active' => true,
        'genere_at' => now(),
    ]);
    QrCode::create([
        'contribuable_id' => $otherProfile->id,
        'code' => 'QR-OTHER-PRIVATE',
        'is_active' => true,
        'genere_at' => now(),
    ]);

    $this->actingAs($taxpayer, 'sanctum')
        ->getJson('/api/qr-codes')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $ownQr->id)
        ->assertJsonMissing(['code' => 'QR-OTHER-PRIVATE']);
});

test('communal staff can generate a QR code and read tax details only through the authenticated verifier', function () {
    $manager = municipalUserWithPermissions(
        ['qr.generate', 'qr.verify'],
        'responsable_commune'
    );
    $taxpayer = User::create([
        'nom' => 'Rakoto',
        'prenom' => 'Miora',
        'email' => 'qr-private-owner@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $type = ContribuableType::create([
        'nom' => 'Commerçant',
        'description' => 'Contribuable commerçant',
    ]);
    $zone = Zone::create(['nom' => 'Zone Centrale']);
    $fokontany = Fokontany::create(['nom' => 'Fokontany Analakely']);
    $marche = Marche::create(['nom' => 'Marché Municipal']);
    $profile = Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-QR-PRIVATE',
        'cin' => 'CIN-PRIVATE-123',
        'activite' => 'Commerce ambulant',
        'contribuables_type_id' => $type->id,
        'zone_id' => $zone->id,
        'fokontany_id' => $fokontany->id,
        'marche_id' => $marche->id,
        'emplacement' => 'Bloc B, emplacement 12',
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'qr-private-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'QR-PRIVATE-TAX',
        'libelle' => 'Taxe communale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 500,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $obligation = Obligation::create([
        'contribuable_id' => $taxpayer->id,
        'taxe_id' => $taxe->id,
        'periode_debut' => '2026-10-01',
        'periode_fin' => '2026-10-31',
        'date_echeance' => today()->addDays(5)->toDateString(),
        'montant_du' => 500,
        'montant_paye' => 125,
        'montant_exonere' => 0,
        'statut' => 'partiellement_payee',
    ]);

    $this->getJson('/api/qr-codes-verifier/unused-private-code')
        ->assertUnauthorized();

    $generated = $this->actingAs($manager, 'sanctum')
        ->postJson('/api/qr-codes', ['contribuable_id' => $profile->id])
        ->assertCreated();
    $code = $generated->json('code');

    $this->getJson("/api/qr-codes-verifier/{$code}")
        ->assertOk()
        ->assertJsonPath('contribuable.nom', 'Rakoto')
        ->assertJsonPath('contribuable.id', $taxpayer->id)
        ->assertJsonPath('contribuable.activite', 'Commerce ambulant')
        ->assertJsonPath('contribuable.zone', 'Zone Centrale')
        ->assertJsonPath('contribuable.fokontany', 'Fokontany Analakely')
        ->assertJsonPath('contribuable.marche', 'Marché Municipal')
        ->assertJsonPath('contribuable.emplacement', 'Bloc B, emplacement 12')
        ->assertJsonPath('taxes.0.libelle', 'Taxe communale')
        ->assertJsonPath('taxes.0.id', $obligation->id)
        ->assertJsonPath('taxes.0.periode_debut', '2026-10-01')
        ->assertJsonPath('taxes.0.montant_paye', '125.00')
        ->assertJsonPath('taxes.0.reste_a_payer', '375.00')
        ->assertJsonMissing(['cin' => 'CIN-PRIVATE-123']);
});

test('collector QR verification is limited to assigned zones', function () {
    $collector = municipalUserWithPermissions(['qr.verify'], 'agent_collecteur');
    $zone = Zone::create(['nom' => 'Zone du contribuable']);
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Lova',
        'email' => 'qr-zone-owner@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $profile = Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-QR-ZONE',
        'zone_id' => $zone->id,
        'statut' => 'actif',
    ]);
    $qrCode = QrCode::create([
        'contribuable_id' => $profile->id,
        'code' => 'QR-OUTSIDE-AGENT-ZONE',
        'is_active' => true,
        'genere_at' => now(),
    ]);

    $this->actingAs($collector, 'sanctum')
        ->getJson("/api/qr-codes-verifier/{$qrCode->code}")
        ->assertNotFound();
});
