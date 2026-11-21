<?php

use App\Models\Affectation;
use App\Models\Contribuable;
use App\Models\ContribuableType;
use App\Models\Fokontany;
use App\Models\Marche;
use App\Models\Obligation;
use App\Models\Periodicite;
use App\Models\Role;
use App\Models\Taxe;
use App\Models\User;
use App\Models\Zone;
use Illuminate\Support\Facades\DB;

function userWithPermission(string $permission): User
{
    $role = Role::create([
        'nom' => 'test-role',
        'description' => 'Rôle pour tests',
        'is_active' => true,
    ]);

    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => $permission,
        'description' => $permission,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $role->permissions()->attach($permissionId);

    return User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);
}

test('obligation generation requires the matching permission', function () {
    $this->postJson('/api/obligations/generate', [
        'date_reference' => '2026-10-12',
    ])->assertUnauthorized();
});

test('taxpayers can only list and view their own obligations', function () {
    $role = Role::create([
        'nom' => 'contribuables',
        'description' => 'Rôle contribuable pour le test',
        'is_active' => true,
    ]);
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.view',
        'description' => 'Consulter les obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $role->permissions()->attach($permissionId);

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Jean',
        'email' => 'obligation-owner@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $otherTaxpayer = User::create([
        'nom' => 'Rakoto',
        'prenom' => 'Marie',
        'email' => 'obligation-other@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    $periodicite = Periodicite::create([
        'code' => 'obligation-view-monthly-test',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'OBLIGATION-VIEW-TEST',
        'libelle' => 'Taxe de test des accès',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $ownedObligation = Obligation::create([
        'contribuable_id' => $taxpayer->id,
        'taxe_id' => $taxe->id,
        'periode_debut' => '2026-10-01',
        'periode_fin' => '2026-10-31',
        'date_echeance' => '2026-11-15',
        'montant_du' => 1000,
        'montant_paye' => 250,
        'montant_exonere' => 150,
        'statut' => 'a_payer',
    ]);
    $otherObligation = Obligation::create([
        'contribuable_id' => $otherTaxpayer->id,
        'taxe_id' => $taxe->id,
        'periode_debut' => '2026-10-01',
        'periode_fin' => '2026-10-31',
        'date_echeance' => '2026-11-15',
        'montant_du' => 2000,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);

    $this->actingAs($taxpayer, 'sanctum')
        ->getJson('/api/obligations')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $ownedObligation->id)
        ->assertJsonPath('0.reference', $ownedObligation->reference)
        ->assertJsonPath('0.reste_a_payer', '600.00')
        ->assertJsonMissingPath('1.id');
    expect($ownedObligation->reference)->toMatch('/^CTL-OBL-\d{4}-\d{5}$/');

    $this->actingAs($taxpayer, 'sanctum')
        ->getJson('/api/obligations/'.$otherObligation->id)
        ->assertNotFound();

    $this->actingAs($taxpayer, 'sanctum')
        ->getJson('/api/obligations/'.$ownedObligation->id)
        ->assertOk()
        ->assertJsonPath('id', $ownedObligation->id);
});

test('monthly obligations are generated once for each active taxpayer and only from active affectations', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Jean',
        'email' => 'taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);

    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-C-000001',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'monthly-test',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $taxe = Taxe::create([
        'code' => 'TAXE-TEST',
        'libelle' => 'Droit mensuel',
        'nature' => 'redevance',
        'type_montant' => 'fixe',
        'montant_fixe' => 2500,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $taxeSansAffectation = Taxe::create([
        'code' => 'TAXE-SANS-AFFECTATION',
        'libelle' => 'Taxe sans affectation',
        'nature' => 'redevance',
        'type_montant' => 'fixe',
        'montant_fixe' => 1000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 1);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 0);

    $this->assertDatabaseCount('obligations', 1);
    $this->assertDatabaseCount('notifications', 1);
    $this->assertDatabaseHas('obligations', [
        'contribuable_id' => $taxpayer->id,
        'taxe_id' => $taxe->id,
        'montant_du' => 2500,
        'periode_debut' => '2026-10-01 00:00:00',
        'periode_fin' => '2026-10-31 00:00:00',
    ]);
    $this->assertDatabaseMissing('obligations', [
        'taxe_id' => $taxeSansAffectation->id,
        'contribuable_id' => $taxpayer->id,
    ]);
});

test('custom tax periodicities use the tax day interval and grace period', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Jean',
        'email' => 'custom-period-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-CUSTOM-INTERVAL',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'custom-tax-interval-test',
        'libelle' => 'Personnalisée',
        'frequence' => 'personnalisee',
        'regles_echeance' => json_encode(['intervalle_jours' => 30]),
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-CUSTOM-INTERVAL-TEST',
        'libelle' => 'Droit personnalisé',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 2500,
        'periodicite_id' => $periodicite->id,
        'n' => 7,
        'date_debut' => '2026-10-01',
        'delai_paiement_jours' => 2,
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-10-01',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 1);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-10-08 00:00:00',
        'periode_fin' => '2026-10-14 00:00:00',
        'date_echeance' => '2026-10-16 00:00:00',
        'montant_du' => '2500.00',
    ]);
});

test('tax periodicity and grace period apply to all its affectations', function () {
    $administrator = userWithPermission('obligations.generate');
    $monthlyZone = Zone::create(['nom' => 'Zone mensuelle']);
    $quarterlyZone = Zone::create(['nom' => 'Zone trimestrielle']);

    $monthlyTaxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Mensuel',
        'email' => 'monthly-zone@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $monthlyTaxpayer->id,
        'reference' => 'CLT-MONTHLY-ZONE',
        'zone_id' => $monthlyZone->id,
        'statut' => 'actif',
    ]);

    $quarterlyTaxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Trimestriel',
        'email' => 'quarterly-zone@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $quarterlyTaxpayer->id,
        'reference' => 'CLT-QUARTERLY-ZONE',
        'zone_id' => $quarterlyZone->id,
        'statut' => 'actif',
    ]);

    $monthly = Periodicite::create([
        'code' => 'affectation-monthly-test',
        'libelle' => 'Mensuelle affectation',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $quarterly = Periodicite::create([
        'code' => 'affectation-quarterly-test',
        'libelle' => 'Trimestrielle affectation',
        'frequence' => 'trimestrielle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-HE-TRA-TRANO-AFFECTATION',
        'libelle' => 'He tra trano',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 9000,
        'periodicite_id' => $monthly->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 5,
        'is_active' => true,
    ]);

    $monthlyAffectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $monthly->id,
        'zone_id' => $monthlyZone->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 5,
        'is_active' => true,
    ]);
    $quarterlyAffectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $quarterly->id,
        'zone_id' => $quarterlyZone->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 10,
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 2);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $monthlyTaxpayer->id,
        'affectation_id' => $monthlyAffectation->id,
        'periode_debut' => '2026-10-01 00:00:00',
        'periode_fin' => '2026-10-31 00:00:00',
        'date_echeance' => '2026-11-05 00:00:00',
    ]);
    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $quarterlyTaxpayer->id,
        'affectation_id' => $quarterlyAffectation->id,
        'periode_debut' => '2026-10-01 00:00:00',
        'periode_fin' => '2026-10-31 00:00:00',
        'date_echeance' => '2026-11-05 00:00:00',
    ]);
});

test('affectation generation targets contributors through municipal reference IDs', function () {
    $administrator = userWithPermission('obligations.generate');
    $type = ContribuableType::create([
        'nom' => 'Commerçant',
        'description' => 'Type de test',
    ]);
    $zone = Zone::create(['nom' => 'Zone Cible']);
    $otherZone = Zone::create(['nom' => 'Autre zone']);
    $marche = Marche::create(['nom' => 'Marché Cible']);
    $fokontany = Fokontany::create(['nom' => 'Fokontany Cible']);

    $matchingTaxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Ciblé',
        'email' => 'target-match@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $matchingTaxpayer->id,
        'reference' => 'CLT-TARGET-MATCH',
        'contribuables_type_id' => $type->id,
        'zone_id' => $zone->id,
        'marche_id' => $marche->id,
        'fokontany_id' => $fokontany->id,
        'statut' => 'actif',
    ]);

    $nonMatchingTaxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Non ciblé',
        'email' => 'target-no-match@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $nonMatchingTaxpayer->id,
        'reference' => 'CLT-TARGET-NO-MATCH',
        'contribuables_type_id' => $type->id,
        'zone_id' => $otherZone->id,
        'marche_id' => $marche->id,
        'fokontany_id' => $fokontany->id,
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'targeted-monthly-test',
        'libelle' => 'Mensuelle ciblée',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-TARGETED-TEST',
        'libelle' => 'Taxe ciblée',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 7500,
        'contribuables_type_id' => $type->id,
        'zone_id' => $zone->id,
        'marche_id' => $marche->id,
        'fokontany_id' => $fokontany->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'contribuables_type_id' => $type->id,
        'zone_id' => $zone->id,
        'marche_id' => $marche->id,
        'fokontany_id' => $fokontany->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 1);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $matchingTaxpayer->id,
        'montant_du' => 7500,
    ]);
    $this->assertDatabaseMissing('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $nonMatchingTaxpayer->id,
    ]);
});

test('surface based taxes generate obligations from each taxpayer surface and report missing bases', function () {
    $administrator = userWithPermission('obligations.generate');
    $periodicite = Periodicite::create([
        'code' => 'surface-monthly-test',
        'libelle' => 'Mensuelle surface',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);

    $taxe = Taxe::create([
        'code' => 'TAXE-SURFACE-TEST',
        'libelle' => 'Taxe par surface',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'regle_calcul' => 'surface * tarif_unitaire',
        'base_calcul' => 'surface',
        'tarif_unitaire' => 2000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $withSurface = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Surface',
        'email' => 'surface-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $withSurface->id,
        'reference' => 'CLT-SURFACE-1',
        'surface' => 4,
        'statut' => 'actif',
    ]);

    $withoutSurface = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Sans surface',
        'email' => 'no-surface-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $withoutSurface->id,
        'reference' => 'CLT-SURFACE-2',
        'statut' => 'actif',
    ]);

    $response = $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ]);

    $response->assertOk()
        ->assertJsonPath('created_count', 1)
        ->assertJsonPath('skipped_count', 1)
        ->assertJsonPath('skipped.0.contribuable_id', $withoutSurface->id);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $withSurface->id,
        'montant_du' => 8000,
    ]);
    $this->assertDatabaseMissing('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $withoutSurface->id,
    ]);
});

test('unit based tax obligations multiply the unit count by the configured rate', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Unités',
        'email' => 'units-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-UNITS-1',
        'nombre_unites' => 3,
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'units-monthly-test',
        'libelle' => 'Mensuelle unités',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-UNITS-TEST',
        'libelle' => 'Taxe par unité',
        'nature' => 'redevance',
        'type_montant' => 'regle',
        'regle_calcul' => 'nombre_unites * tarif_unitaire',
        'base_calcul' => 'nombre_unites',
        'tarif_unitaire' => 1500,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 1);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'montant_du' => 4500,
    ]);
});

test('rule obligations multiply every supported combination and preserve their calculation snapshot', function () {
    $administrator = userWithPermission('obligations.generate');
    $this->travelTo(now()->setDate(2026, 10, 12));
    $cases = [
        ['surface', 25],
        ['nombre_unites', 30],
        ['jour_stand', 40],
        [['surface', 'jour_stand'], 100],
        [['nombre_unites', 'jour_stand'], 120],
        [['surface', 'nombre_unites', 'jour_stand'], 300],
    ];

    foreach ($cases as $index => [$parameters, $expected]) {
        $parameters = (array) $parameters;
        $taxpayer = User::create([
            'nom' => 'Rabe',
            'prenom' => 'Combinaison '.$index,
            'email' => "calculation-combination-{$index}@example.test",
            'password' => 'password',
            'role' => 'contribuables',
            'is_active' => true,
        ]);
        Contribuable::create([
            'user_id' => $taxpayer->id,
            'reference' => 'CLT-CALC-COMBO-'.$index,
            'surface' => 2.5,
            'nombre_unites' => 3,
            'statut' => 'actif',
        ]);

        $periodicite = Periodicite::create([
            'code' => 'calculation-combination-'.$index,
            'libelle' => 'Mensuelle combinaison '.$index,
            'frequence' => 'mensuelle',
            'is_active' => true,
        ]);
        $taxe = Taxe::create([
            'code' => 'TAX-CALC-COMBO-'.$index,
            'libelle' => 'Taxe combinaison '.$index,
            'nature' => 'redevance',
            'type_montant' => 'regle',
            'parametres_calcul' => $parameters,
            'base_calcul' => count($parameters) === 1 ? $parameters[0] : null,
            'regle_calcul' => implode(' * ', [...$parameters, 'tarif_unitaire']),
            'tarif_unitaire' => 10,
            'is_active' => true,
        ]);
        $affectation = Affectation::create([
            'taxe_id' => $taxe->id,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
            'is_active' => true,
        ]);

        $response = $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/obligations', [
                'contribuable_id' => $taxpayer->id,
                'affectation_id' => $affectation->id,
                'date_echeance' => '2026-10-31',
                'quantites' => [
                    'surface' => 2.5,
                    'nombre_unites' => 3,
                    'jour_stand' => 4,
                ],
            ])
            ->assertCreated()
            ->assertJsonPath('montant_du', number_format($expected, 2, '.', ''))
            ->assertJsonPath('configuration_calcul.parametres_calcul', $parameters)
            ->assertJsonPath('configuration_calcul.tarif_unitaire', '10.00');

        $taxe->update(['tarif_unitaire' => 999]);

        expect(Obligation::findOrFail($response->json('id'))->configuration_calcul['tarif_unitaire'])
            ->toBe('10.00');
    }
});

test('individual affectations collect calculation quantities and use them for obligations', function () {
    $administrator = userWithPermission('affectations.create');
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.generate',
        'description' => 'Générer des obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    Role::query()
        ->where('nom', $administrator->role)
        ->firstOrFail()
        ->permissions()
        ->attach($permissionId);
    $this->travelTo(now()->setDate(2026, 10, 12));

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Surface affectée',
        'email' => 'assigned-calculation-quantity@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-ASSIGNED-CALC-QUANTITY',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'assigned-calculation-quantity',
        'libelle' => 'Mensuelle quantités affectées',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-ASSIGNED-CALC-QUANTITY',
        'libelle' => 'Taxe avec quantités affectées',
        'nature' => 'redevance',
        'type_montant' => 'regle',
        'parametres_calcul' => ['surface', 'nombre_unites'],
        'tarif_unitaire' => 10,
        'is_active' => true,
    ]);

    $payload = [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
    ];

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('surface');

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', $payload + ['surface' => 2.5])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('nombre_unites');

    $affectationResponse = $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', $payload + [
            'surface' => 2.5,
            'nombre_unites' => 3,
        ])
        ->assertCreated()
        ->assertJsonPath('surface', '2.50')
        ->assertJsonPath('nombre_unites', 3);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectationResponse->json('id'),
            'date_echeance' => '2026-10-31',
        ])
        ->assertCreated()
        ->assertJsonPath('montant_du', '75.00')
        ->assertJsonPath('configuration_calcul.quantites.surface', '2.50')
        ->assertJsonPath('configuration_calcul.quantites.nombre_unites', 3);
});

test('individual affectations use calculation quantities already present in the taxpayer profile', function () {
    $administrator = userWithPermission('affectations.create');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Profil renseigné',
        'email' => 'profile-calculation-values@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-PROFILE-CALCULATION-VALUES',
        'surface' => 12,
        'nombre_unites' => 2,
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'profile-calculation-monthly',
        'libelle' => 'Mensuelle profil calcul',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-PROFILE-CALCULATION',
        'libelle' => 'Taxe calculée depuis le profil',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['surface', 'nombre_unites'],
        'tarif_unitaire' => 10,
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', [
            'taxe_id' => $taxe->id,
            'contribuable_id' => $taxpayer->id,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
        ])
        ->assertCreated();
});

test('affectations require the configured quantity, duration, and night values and calculate them', function () {
    $administrator = userWithPermission('affectations.create');
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.generate',
        'description' => 'Générer des obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    Role::query()
        ->where('nom', $administrator->role)
        ->firstOrFail()
        ->permissions()
        ->attach($permissionId);
    $this->travelTo(now()->setDate(2026, 10, 12));

    $cases = [
        ['quantite', 'quantite', 3.5, '35.00'],
        ['nombre_jours', 'nombre_jours', 4, '40.00'],
        ['nombre_nuitees', 'nombre_nuitees', 2, '20.00'],
    ];

    foreach ($cases as $index => [$parameter, $field, $value, $expectedAmount]) {
        $taxpayer = User::create([
            'nom' => 'Rabe',
            'prenom' => $parameter,
            'email' => "{$parameter}-affectation@example.test",
            'password' => 'password',
            'role' => 'contribuables',
            'is_active' => true,
        ]);
        Contribuable::create([
            'user_id' => $taxpayer->id,
            'reference' => 'CLT-'.strtoupper($parameter),
            'statut' => 'actif',
        ]);
        $periodicite = Periodicite::create([
            'code' => "calculation-field-{$index}",
            'libelle' => "Mensuelle {$parameter}",
            'frequence' => 'mensuelle',
            'is_active' => true,
        ]);
        $taxe = Taxe::create([
            'code' => "TAX-CALC-FIELD-{$index}",
            'libelle' => "Taxe {$parameter}",
            'nature' => 'taxe',
            'type_montant' => 'regle',
            'parametres_calcul' => [$parameter],
            'base_calcul' => $parameter,
            'tarif_unitaire' => 10,
            'is_active' => true,
        ]);
        $assignmentPayload = [
            'taxe_id' => $taxe->id,
            'contribuable_id' => $taxpayer->id,
            'periodicite_id' => $periodicite->id,
            'date_debut' => '2026-01-01',
        ];

        $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/affectations', $assignmentPayload)
            ->assertUnprocessable()
            ->assertJsonValidationErrors($field);

        $affectation = $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/affectations', $assignmentPayload + [$field => $value])
            ->assertCreated()
            ->json();

        $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/obligations', [
                'contribuable_id' => $taxpayer->id,
                'affectation_id' => $affectation['id'],
                'date_echeance' => '2026-10-31',
            ])
            ->assertCreated()
            ->assertJsonPath('montant_du', $expectedAmount);
    }
});

test('percentage affectations accept a taxable base and calculate its configured rate', function () {
    $administrator = userWithPermission('affectations.create');
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.generate',
        'description' => 'Générer des obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    Role::query()
        ->where('nom', $administrator->role)
        ->firstOrFail()
        ->permissions()
        ->attach($permissionId);
    $this->travelTo(now()->setDate(2026, 10, 12));

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Base imposable',
        'email' => 'taxable-base@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-TAXABLE-BASE',
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'taxable-base-monthly',
        'libelle' => 'Mensuelle base imposable',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-PERCENTAGE-BASE',
        'libelle' => 'Taxe proportionnelle',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['pourcentage'],
        'tarif_unitaire' => 5,
        'is_active' => true,
    ]);
    $assignmentPayload = [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
    ];

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', $assignmentPayload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('prix_reference');

    $affectation = $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/affectations', $assignmentPayload + ['base_imposable' => 20000])
        ->assertCreated()
        ->assertJsonPath('prix_reference', '20000.00')
        ->json();

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectation['id'],
            'date_echeance' => '2026-10-31',
        ])
        ->assertCreated()
        ->assertJsonPath('montant_du', '1000.00')
        ->assertJsonPath('configuration_calcul.base_imposable', '20000.00');
});

test('bracket tax selects the matching fixed amount and rejects uncovered values', function () {
    $administrator = userWithPermission('affectations.create');
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.generate',
        'description' => 'Générer des obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    Role::query()
        ->where('nom', $administrator->role)
        ->firstOrFail()
        ->permissions()
        ->attach($permissionId);
    $this->travelTo(now()->setDate(2026, 10, 12));

    $periodicite = Periodicite::create([
        'code' => 'bracket-tax-monthly',
        'libelle' => 'Mensuelle tranche',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-BRACKET-TEST',
        'libelle' => 'Taxe progressive',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['tranche'],
        'base_calcul' => 'quantite',
        'tranches' => [
            ['minimum' => 0, 'maximum' => 5, 'montant' => 100],
            ['minimum' => 5, 'maximum' => 10, 'montant' => 200],
        ],
        'is_active' => true,
    ]);

    foreach ([[5, 200], [10, null]] as $index => [$quantity, $expectedAmount]) {
        $taxpayer = User::create([
            'nom' => 'Rabe',
            'prenom' => "Tranche {$index}",
            'email' => "bracket-taxpayer-{$index}@example.test",
            'password' => 'password',
            'role' => 'contribuables',
            'is_active' => true,
        ]);
        Contribuable::create([
            'user_id' => $taxpayer->id,
            'reference' => "CLT-BRACKET-{$index}",
            'statut' => 'actif',
        ]);
        $affectation = $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/affectations', [
                'taxe_id' => $taxe->id,
                'contribuable_id' => $taxpayer->id,
                'periodicite_id' => $periodicite->id,
                'date_debut' => '2026-01-01',
                'quantite' => $quantity,
            ])
            ->assertCreated()
            ->json();

        $obligationRequest = $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/obligations', [
                'contribuable_id' => $taxpayer->id,
                'affectation_id' => $affectation['id'],
                'date_echeance' => '2026-10-31',
            ]);

        if ($expectedAmount === null) {
            $obligationRequest->assertUnprocessable()
                ->assertJsonValidationErrors('tranches');
            $this->assertDatabaseMissing('obligations', [
                'taxe_id' => $taxe->id,
                'contribuable_id' => $taxpayer->id,
            ]);

            continue;
        }

        $obligationRequest->assertCreated()
            ->assertJsonPath('montant_du', '200.00')
            ->assertJsonPath('configuration_calcul.mesure', 'quantite')
            ->assertJsonPath('configuration_calcul.valeur_mesuree', '5.00')
            ->assertJsonPath('configuration_calcul.montant_calcule', '200.00');
    }
});

test('manual obligation asks for missing calculation quantities and accepts their validated values', function () {
    $administrator = userWithPermission('obligations.generate');
    $this->travelTo(now()->setDate(2026, 10, 12));
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Base manquante',
        'email' => 'missing-calculation-base@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-MISSING-CALC-BASE',
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'missing-calculation-monthly',
        'libelle' => 'Mensuelle base manquante',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-MISSING-CALC-BASE',
        'libelle' => 'Taxe avec base manquante',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['surface', 'jour_stand'],
        'tarif_unitaire' => 100,
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $payload = [
        'contribuable_id' => $taxpayer->id,
        'affectation_id' => $affectation->id,
        'date_echeance' => '2026-10-31',
    ];

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('quantites');

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', $payload + [
            'quantites' => ['surface' => 3.5, 'jour_stand' => 4],
        ])
        ->assertCreated()
        ->assertJsonPath('montant_du', '1400.00')
        ->assertJsonPath('configuration_calcul.quantites.surface', 3.5)
        ->assertJsonPath('configuration_calcul.quantites.jour_stand', 4);
});

test('daily stand taxes multiply the assigned days by the daily rate', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Stand',
        'email' => 'daily-stand-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-DAILY-STAND',
        'emplacement' => 'Stand 12',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'daily-stand-monthly-test',
        'libelle' => 'Mensuelle stand',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-DAILY-STAND-TEST',
        'libelle' => 'Droit journalier par stand',
        'nature' => 'redevance',
        'type_montant' => 'regle',
        'regle_calcul' => 'jour_stand * tarif_unitaire',
        'base_calcul' => 'jour_stand',
        'tarif_unitaire' => 100,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    Affectation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'date_debut' => '2026-01-01',
        'nombre_jours' => 12,
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations/generate', [
            'taxe_id' => $taxe->id,
            'date_reference' => '2026-10-12',
        ])
        ->assertOk()
        ->assertJsonPath('created_count', 1);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'montant_du' => 1200,
    ]);
});

test('manual obligations reject duplicate periods and mismatched zones', function () {
    $administrator = userWithPermission('obligations.generate');
    $zone = Zone::create(['nom' => 'Zone affectation manuelle']);
    $otherZone = Zone::create(['nom' => 'Autre zone affectation manuelle']);
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Affecté',
        'email' => 'manual-group-match@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-MANUAL-GROUP-MATCH',
        'zone_id' => $zone->id,
        'statut' => 'actif',
    ]);
    $otherTaxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Autre',
        'email' => 'manual-group-other@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $otherTaxpayer->id,
        'reference' => 'CLT-MANUAL-GROUP-OTHER',
        'zone_id' => $otherZone->id,
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'manual-group-monthly-test',
        'libelle' => 'Mensuelle affectation manuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-MANUAL-GROUP',
        'libelle' => 'Taxe affectation groupée',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1500,
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'zone_id' => $zone->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 0,
        'is_active' => true,
    ]);

    $this->travelTo(now()->setDate(2026, 10, 12));
    $payload = [
        'affectation_id' => $affectation->id,
        'date_echeance' => '2026-10-10',
    ];

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'date_echeance' => '2026-10-10',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('affectation_id');

    $matchedPayload = $payload + ['contribuable_id' => $taxpayer->id];

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', $matchedPayload)
        ->assertCreated()
        ->assertJsonPath('montant_du', '1500.00')
        ->assertJsonPath('periode_debut', '2026-10-01T00:00:00.000000Z')
        ->assertJsonPath('periode_fin', '2026-10-31T00:00:00.000000Z')
        ->assertJsonPath('statut', 'en_retard');

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'affectation_id' => $affectation->id,
        'periode_debut' => '2026-10-01 00:00:00',
        'periode_fin' => '2026-10-31 00:00:00',
        'date_echeance' => '2026-10-10 00:00:00',
        'montant_du' => 1500,
        'statut' => 'en_retard',
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', $matchedPayload)
        ->assertStatus(409)
        ->assertJsonPath('message', 'Une obligation existe déjà pour ce contribuable, cette taxe et cette période.');

    $this->assertDatabaseCount('obligations', 1);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', $payload + [
            'contribuable_id' => $otherTaxpayer->id,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('affectation_id');
});

test('manual obligations use the commune calendar date near UTC midnight', function () {
    $administrator = userWithPermission('obligations.generate');
    $this->travelTo('2026-11-16 21:00:00 UTC');

    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Calendar boundary',
        'email' => 'business-calendar-boundary@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-BUSINESS-CALENDAR',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'business-calendar-monthly',
        'libelle' => 'Mensuelle date locale',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAX-BUSINESS-CALENDAR',
        'libelle' => 'Taxe date locale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 500,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-11-16',
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-11-17',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectation->id,
            'date_echeance' => '2026-11-30',
        ])
        ->assertCreated()
        ->assertJsonPath('periode_debut', '2026-11-01T00:00:00.000000Z')
        ->assertJsonPath('periode_fin', '2026-11-30T00:00:00.000000Z');
});

test('manual obligations use affectation targeting instead of legacy tax filters', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayerZone = Zone::create(['nom' => 'Zone du contribuable sans filtre affectation']);
    $legacyTaxZone = Zone::create(['nom' => 'Ancienne zone de la taxe']);
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Sans filtre',
        'email' => 'manual-legacy-tax-filter@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-MANUAL-LEGACY-TAX-FILTER',
        'zone_id' => $taxpayerZone->id,
        'statut' => 'actif',
    ]);
    $periodicite = Periodicite::create([
        'code' => 'manual-legacy-tax-filter-monthly',
        'libelle' => 'Mensuelle sans filtre affectation',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-LEGACY-ZONE-FILTER',
        'libelle' => 'Taxe avec ancien filtre',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1500,
        'zone_id' => $legacyTaxZone->id,
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'delai_paiement_jours' => 0,
        'is_active' => true,
    ]);

    $this->travelTo(now()->setDate(2026, 10, 12));

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectation->id,
            'date_echeance' => '2026-10-31',
        ])
        ->assertCreated()
        ->assertJsonPath('affectation_id', $affectation->id)
        ->assertJsonPath('taxe_id', $taxe->id);

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'affectation_id' => $affectation->id,
    ]);
});

test('manually created daily stand obligations use the days from the matching affectation', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Manuel stand',
        'email' => 'manual-daily-stand@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-MANUAL-DAILY-STAND',
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'manual-daily-stand-test',
        'libelle' => 'Mensuelle manuelle stand',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-MANUAL-DAILY-STAND',
        'libelle' => 'Taxe journalière manuelle',
        'nature' => 'redevance',
        'type_montant' => 'regle',
        'regle_calcul' => 'jour_stand * tarif_unitaire',
        'base_calcul' => 'jour_stand',
        'tarif_unitaire' => 100,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'date_debut' => '2026-01-01',
        'nombre_jours' => 12,
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectation->id,
            'date_echeance' => '2026-11-15',
        ])
        ->assertCreated()
        ->assertJsonPath('montant_du', '1200.00');

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'affectation_id' => $affectation->id,
        'montant_du' => 1200,
    ]);
});

test('manually created rule based obligations use the taxpayer base instead of a submitted amount', function () {
    $administrator = userWithPermission('obligations.generate');
    $taxpayer = User::create([
        'nom' => 'Rabe',
        'prenom' => 'Manuel',
        'email' => 'manual-calculation-taxpayer@example.test',
        'password' => 'password',
        'role' => 'contribuables',
        'is_active' => true,
    ]);
    Contribuable::create([
        'user_id' => $taxpayer->id,
        'reference' => 'CLT-MANUAL-CALC',
        'surface' => 4,
        'statut' => 'actif',
    ]);

    $periodicite = Periodicite::create([
        'code' => 'manual-calculation-test',
        'libelle' => 'Mensuelle manuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'TAXE-MANUAL-CALC',
        'libelle' => 'Taxe calculée manuellement',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'regle_calcul' => 'surface * tarif_unitaire',
        'base_calcul' => 'surface',
        'tarif_unitaire' => 2000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/obligations', [
            'contribuable_id' => $taxpayer->id,
            'affectation_id' => $affectation->id,
            'date_echeance' => '2026-11-15',
        ])
        ->assertCreated()
        ->assertJsonPath('montant_du', '8000.00');

    $this->assertDatabaseHas('obligations', [
        'taxe_id' => $taxe->id,
        'contribuable_id' => $taxpayer->id,
        'montant_du' => 8000,
    ]);
});
