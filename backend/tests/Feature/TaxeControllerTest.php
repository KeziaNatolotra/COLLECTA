<?php

use App\Models\Affectation;
use App\Models\Periodicite;
use App\Models\Role;
use App\Models\Taxe;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function taxeControllerTestUser(array $permissions): User
{
    $role = Role::create([
        'nom' => 'taxe-test-role',
        'description' => 'Rôle de test des taxes',
        'is_active' => true,
    ]);

    $permissionIds = collect($permissions)->map(function (string $permission): int {
        return DB::table('permissions')->insertGetId([
            'nom' => $permission,
            'description' => $permission,
            'is_active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);
    });
    $role->permissions()->attach($permissionIds);

    return User::create([
        'nom' => 'Administrateur',
        'prenom' => 'Test',
        'email' => 'taxe-test@example.test',
        'password' => 'password',
        'role' => $role->nom,
        'is_active' => true,
    ]);
}

function taxeControllerTestPeriodicity(string $frequency = 'mensuelle'): Periodicite
{
    return Periodicite::create([
        'code' => 'taxe-test-periodicity',
        'libelle' => $frequency === 'personnalisee' ? 'Personnalisée' : 'Mensuelle',
        'frequence' => $frequency,
        'is_active' => true,
    ]);
}

function taxeControllerTestTax(Periodicite $periodicite): Taxe
{
    return Taxe::create([
        'code' => 'CLT-TAX-TEST',
        'libelle' => 'Droit de marché',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1000,
        'periodicite_id' => $periodicite->id,
        'date_debut' => today()->toDateString(),
    ]);
}

test('taxes use the submitted descriptor in their reference and fall back to a sequence', function () {
    $administrator = taxeControllerTestUser(['taxes.create']);
    $periodicite = taxeControllerTestPeriodicity('personnalisee');

    $response = $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'TAX-MARCHE-JOUR',
            'libelle' => 'Droit de marché',
            'nature' => 'taxe',
            'montant' => 1250,
            'periodicite_id' => $periodicite->id,
            'n' => 7,
            'delai' => 3,
            'partiel' => true,
        ])
        ->assertCreated()
        ->assertJsonPath('libelle', 'Droit de marché')
        ->assertJsonPath('periodicite.id', $periodicite->id)
        ->assertJsonPath('n', 7)
        ->assertJsonPath('delai', 3)
        ->assertJsonPath('partiel', true);

    expect($response->json('code'))->toBe('CTL-TAX-MARCHE-JOUR');
    $this->assertDatabaseHas('taxes', [
        'code' => $response->json('code'),
        'montant_fixe' => '1250.00',
        'periodicite_id' => $periodicite->id,
        'n' => 7,
        'delai_paiement_jours' => 3,
        'partiel' => true,
    ]);
    $this->assertDatabaseCount('obligations', 0);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', [
            'code' => 'CTL-TAX-MARCHE-JOUR',
            'libelle' => 'Droit de marché',
            'nature' => 'taxe',
            'montant' => 1250,
            'periodicite_id' => $periodicite->id,
            'n' => 7,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', [
            'libelle' => 'Droit annuel',
            'nature' => 'taxe',
            'montant' => 2500,
            'periodicite_id' => $periodicite->id,
            'n' => 14,
            'delai' => 5,
        ])
        ->assertCreated()
        ->assertJsonPath('code', 'CTL-TAX-001');
});

test('updating a tax preserves its generated code and changes the periodic rule', function () {
    $administrator = taxeControllerTestUser(['taxes.edit']);
    $periodicite = taxeControllerTestPeriodicity();
    $taxe = taxeControllerTestTax($periodicite);

    $this->actingAs($administrator, 'sanctum')
        ->putJson("/api/taxes/{$taxe->id}", [
            'code' => 'CODE-MANUEL',
            'libelle' => 'Droit annuel',
            'nature' => 'redevance',
            'montant' => 2500,
            'periodicite_id' => $periodicite->id,
            'delai' => 5,
            'partiel' => true,
        ])
        ->assertOk()
        ->assertJsonPath('code', 'CLT-TAX-TEST')
        ->assertJsonPath('montant', '2500.00')
        ->assertJsonPath('delai', 5)
        ->assertJsonPath('partiel', true);

    $this->assertDatabaseHas('taxes', [
        'id' => $taxe->id,
        'code' => 'CLT-TAX-TEST',
        'libelle' => 'Droit annuel',
        'type_montant' => 'fixe',
        'montant_fixe' => '2500.00',
        'delai_paiement_jours' => 5,
        'partiel' => true,
    ]);
});

test('existing tax codes are normalized during the reference migration', function () {
    $periodicite = taxeControllerTestPeriodicity();
    $taxe = taxeControllerTestTax($periodicite);
    $migration = require database_path(
        'migrations/2026_11_16_182819_standardize_transaction_receipt_tax_obligation_references.php'
    );

    $migration->down();
    $migration->up();

    $this->assertDatabaseHas('taxes', [
        'id' => $taxe->id,
        'code' => 'CTL-TAX-TEST',
    ]);
});

test('custom periodicities require an interval in days', function () {
    $administrator = taxeControllerTestUser(['taxes.create']);
    $periodicite = taxeControllerTestPeriodicity('personnalisee');

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', [
            'libelle' => 'Droit de marché',
            'nature' => 'taxe',
            'montant' => 1250,
            'periodicite_id' => $periodicite->id,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('n')
        ->assertJsonPath(
            'errors.n.0',
            'Le nombre de jours est obligatoire pour une périodicité personnalisée.'
        );

    $this->assertDatabaseMissing('taxes', ['libelle' => 'Droit de marché']);
});

test('assigned taxes cannot be deleted until their assignments are removed', function () {
    $administrator = taxeControllerTestUser(['taxes.delete', 'affectations.deactivate']);
    $periodicite = taxeControllerTestPeriodicity();
    $taxe = taxeControllerTestTax($periodicite);
    $affectation = Affectation::create([
        'taxe_id' => $taxe->id,
        'periodicite_id' => $periodicite->id,
        'date_debut' => today()->toDateString(),
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->deleteJson("/api/taxes/{$taxe->id}")
        ->assertUnprocessable()
        ->assertJsonPath(
            'errors.taxe.0',
            'Retirez d’abord toutes les affectations de cette taxe avant de la supprimer.'
        );
    $this->assertModelExists($taxe);

    $this->actingAs($administrator, 'sanctum')
        ->deleteJson("/api/affectations/{$affectation->id}")
        ->assertNoContent();

    $this->actingAs($administrator, 'sanctum')
        ->deleteJson("/api/taxes/{$taxe->id}")
        ->assertNoContent();
    $this->assertDatabaseMissing('taxes', ['id' => $taxe->id]);
});

test('taxes accept quantity duration and overnight calculation rules', function () {
    $administrator = taxeControllerTestUser(['taxes.create']);
    $periodicite = taxeControllerTestPeriodicity();

    foreach (['quantite', 'nombre_jours', 'nombre_nuitees'] as $index => $parameter) {
        $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/taxes', [
                'libelle' => 'Taxe calculée '.$parameter,
                'nature' => 'taxe',
                'type_montant' => 'regle',
                'parametres_calcul' => [$parameter],
                'tarif_unitaire' => 100,
                'periodicite_id' => $periodicite->id,
            ])
            ->assertCreated()
            ->assertJsonPath('parametres_calcul.0', $parameter)
            ->assertJsonPath('base_calcul', $parameter)
            ->assertJsonPath('tarif_unitaire', '100.00');
    }
});

test('bracket taxes store non-overlapping ranges and reject overlaps', function () {
    $administrator = taxeControllerTestUser(['taxes.create', 'taxes.edit']);
    $periodicite = taxeControllerTestPeriodicity();
    $payload = [
        'libelle' => 'Taxe progressive',
        'nature' => 'taxe',
        'type_montant' => 'regle',
        'parametres_calcul' => ['tranche'],
        'base_calcul' => 'quantite',
        'tranches' => [
            ['minimum' => 0, 'maximum' => 10, 'montant' => 500],
            ['minimum' => 10, 'maximum' => null, 'montant' => 1000],
        ],
        'periodicite_id' => $periodicite->id,
    ];

    $created = $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', $payload)
        ->assertCreated()
        ->assertJsonPath('parametres_calcul.0', 'tranche')
        ->assertJsonPath('base_calcul', 'quantite')
        ->assertJsonPath('tranches.0.minimum', 0)
        ->assertJsonPath('tranches.0.maximum', 10)
        ->assertJsonPath('tranches.1.minimum', 10)
        ->assertJsonPath('tranches.1.maximum', null)
        ->assertJsonPath('tarif_unitaire', null)
        ->json();

    $this->actingAs($administrator, 'sanctum')
        ->putJson("/api/taxes/{$created['id']}", [
            'type_montant' => 'regle',
            'parametres_calcul' => ['tranche'],
            'base_calcul' => 'nombre_nuitees',
            'tranches' => [
                ['minimum' => 0, 'maximum' => 2, 'montant' => 250],
                ['minimum' => 2, 'maximum' => null, 'montant' => 750],
            ],
        ])
        ->assertOk()
        ->assertJsonPath('base_calcul', 'nombre_nuitees')
        ->assertJsonPath('tranches.0.montant', 250);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/taxes', [
            ...$payload,
            'libelle' => 'Taxe avec chevauchement',
            'tranches' => [
                ['minimum' => 0, 'maximum' => 10, 'montant' => 500],
                ['minimum' => 9, 'maximum' => null, 'montant' => 1000],
            ],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('tranches.0.maximum');

    $this->assertDatabaseMissing('taxes', ['libelle' => 'Taxe avec chevauchement']);
});
