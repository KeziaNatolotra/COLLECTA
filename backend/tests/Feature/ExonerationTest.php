<?php

use App\Models\EcritureComptable;
use App\Models\Exoneration;
use App\Models\Obligation;
use App\Models\Periodicite;
use App\Models\Taxe;
use App\Models\User;
use App\Models\UserNotificationSetting;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Storage;

function exonerationFlowUser(string $role, string $email): User
{
    return User::create([
        'nom' => 'Utilisateur',
        'prenom' => 'Test',
        'email' => $email,
        'password' => 'password',
        'role' => $role,
        'is_active' => true,
    ]);
}

function exonerationFlowObligation(User $contributor, float $amount = 1000, ?string $dueDate = null): Obligation
{
    $periodicite = Periodicite::create([
        'code' => 'exoneration-period-'.$contributor->id,
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $taxe = Taxe::create([
        'code' => 'EXO-TAX-'.$contributor->id,
        'libelle' => 'Taxe communale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => $amount,
        'periodicite_id' => $periodicite->id,
        'date_debut' => '2026-01-01',
        'is_active' => true,
    ]);

    return Obligation::create([
        'contribuable_id' => $contributor->id,
        'taxe_id' => $taxe->id,
        'periode_debut' => today()->subMonth()->startOfMonth()->toDateString(),
        'periode_fin' => today()->subMonth()->endOfMonth()->toDateString(),
        'date_echeance' => $dueDate ?? today()->addDays(10)->toDateString(),
        'montant_du' => $amount,
        'montant_paye' => 0,
        'montant_exonere' => 0,
        'statut' => 'a_payer',
    ]);
}

function seedExonerationFlowPermissions(): void
{
    test()->seed([
        RoleSeeder::class,
        PermissionSeeder::class,
        RolePermissionSeeder::class,
    ]);
}

test('exoneration lists can be paginated together without changing their response shape', function () {
    seedExonerationFlowPermissions();

    $contributor = exonerationFlowUser(
        'contribuables',
        'exoneration-pagination-owner@example.test'
    );
    $manager = exonerationFlowUser(
        'responsable_commune',
        'exoneration-pagination-manager@example.test'
    );
    $obligation = exonerationFlowObligation($contributor);

    for ($index = 1; $index <= 26; $index++) {
        $exoneration = Exoneration::create([
            'obligation_id' => $obligation->id,
            'motif' => 'Motif de test pour la pagination '.$index,
            'type_exoneration' => 'partielle',
            'montant_exonere' => 10,
            'date_demande' => today()->subDays($index),
            'demande_par' => $contributor->id,
        ]);

        EcritureComptable::create([
            'obligation_id' => $obligation->id,
            'exoneration_id' => $exoneration->id,
            'enregistre_par' => $manager->id,
            'montant' => 10,
            'libelle' => 'Écriture de test',
            'date_ecriture' => now()->subDays($index),
        ]);
    }

    $this->actingAs($manager, 'sanctum')
        ->getJson('/api/exonerations?page=2')
        ->assertOk()
        ->assertJsonCount(1, 'exonerations')
        ->assertJsonCount(1, 'ecritures_comptables')
        ->assertJsonPath('exonerations_pagination.current_page', 2)
        ->assertJsonPath('exonerations_pagination.per_page', 25)
        ->assertJsonPath('exonerations_pagination.has_more_pages', false)
        ->assertJsonPath('ecritures_pagination.current_page', 2);
});

test('contributor requests a reasoned exemption and finance posts it only after municipal approval', function () {
    seedExonerationFlowPermissions();
    Storage::fake('local');
    $contributor = exonerationFlowUser('contribuables', 'exoneration-owner@example.test');
    $obligation = exonerationFlowObligation($contributor, 1000);
    $municipalManager = exonerationFlowUser('responsable_commune', 'exoneration-municipal@example.test');
    $financeManager = exonerationFlowUser('responsable_financière', 'exoneration-finance@example.test');

    $otherContributor = exonerationFlowUser(
        'contribuables',
        'exoneration-other-owner@example.test'
    );
    $this->actingAs($otherContributor, 'sanctum')
        ->postJson('/api/exonerations', [
            'obligation_id' => $obligation->id,
            'motif' => 'Demande non autorisée sur le dossier d’une autre personne.',
        ])
        ->assertNotFound();

    $response = $this->actingAs($contributor, 'sanctum')
        ->postJson('/api/exonerations', [
            'obligation_id' => $obligation->id,
            'motif' => 'Difficulté économique grave attestée par le fokontany.',
        ]);

    $response->assertCreated()
        ->assertJsonPath('exoneration.statut', 'en_attente')
        ->assertJsonPath('exoneration.type_exoneration', 'total')
        ->assertJsonPath('exoneration.montant_exonere', '1000.00')
        ->assertJsonPath('exoneration.document_available', true)
        ->assertJsonMissingPath('exoneration.document_path');
    $this->assertDatabaseHas('obligations', [
        'id' => $obligation->id,
        'montant_exonere' => 0,
    ]);
    $this->assertDatabaseHas('notifications', [
        'notifiable_id' => $municipalManager->id,
    ]);

    $exonerationId = $response->json('exoneration.id');
    $documentPath = "contribuables/{$contributor->id}/exonerations/demande-{$exonerationId}.pdf";
    Storage::disk('local')->assertExists($documentPath);
    expect(Storage::disk('local')->get($documentPath))->toStartWith('%PDF-');

    $this->actingAs($contributor, 'sanctum')
        ->postJson('/api/paiements', [
            'obligation_id' => $obligation->id,
            'montant' => 1000,
            'numero_telephone' => '0341234567',
            'operateur' => 'mvola',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('obligation_id');

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/approve")
        ->assertForbidden();

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/approve")
        ->assertOk()
        ->assertJsonPath('exoneration.statut', 'approuvee');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligation->id,
        'montant_exonere' => 0,
    ]);

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/register-in-ledger")
        ->assertForbidden();

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/register-in-ledger")
        ->assertOk()
        ->assertJsonPath('message', 'L’exonération a été inscrite dans le livre de comptes et le solde a été recalculé.');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligation->id,
        'montant_exonere' => 1000,
        'statut' => 'exoneree',
    ]);
    $this->assertDatabaseHas('ecritures_comptables', [
        'obligation_id' => $obligation->id,
        'exoneration_id' => $exonerationId,
        'enregistre_par' => $financeManager->id,
        'montant' => 1000,
    ]);
    $this->assertDatabaseHas('exonerations', [
        'id' => $exonerationId,
        'inscrit_par' => $financeManager->id,
    ]);
});

test('contributors cannot choose the exemption amount and rejection leaves the obligation unchanged', function () {
    seedExonerationFlowPermissions();
    $contributor = exonerationFlowUser('contribuables', 'partial-exemption-owner@example.test');
    $obligation = exonerationFlowObligation($contributor, 1000);
    $municipalManager = exonerationFlowUser('responsable_commune', 'partial-exemption-manager@example.test');

    $response = $this->actingAs($contributor, 'sanctum')
        ->postJson('/api/exonerations', [
            'obligation_id' => $obligation->id,
            'motif' => 'Perte temporaire de revenus pour raisons médicales.',
            'type_exoneration' => 'partielle',
            'montant_exonere' => 250,
        ])->assertCreated();
    $this->assertDatabaseHas('exonerations', [
        'id' => $response->json('exoneration.id'),
        'type_exoneration' => 'total',
        'montant_exonere' => 1000,
    ]);
    $exonerationId = $response->json('exoneration.id');

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/reject")
        ->assertOk()
        ->assertJsonPath('exoneration.statut', 'rejetee');

    $this->assertDatabaseHas('obligations', [
        'id' => $obligation->id,
        'montant_exonere' => 0,
    ]);
    $this->assertDatabaseMissing('ecritures_comptables', [
        'exoneration_id' => $exonerationId,
    ]);
    expect($contributor->notifications()->first()->data['status'])->toBe('rejetee');
});

test('approved partial exemption lowers the outstanding balance when finance registers it', function () {
    seedExonerationFlowPermissions();
    $contributor = exonerationFlowUser('contribuables', 'partial-approved-owner@example.test');
    $obligation = exonerationFlowObligation($contributor, 1000);
    $municipalManager = exonerationFlowUser('responsable_commune', 'partial-approved-manager@example.test');
    $financeManager = exonerationFlowUser('responsable_financière', 'partial-approved-finance@example.test');

    $exoneration = Exoneration::create([
        'obligation_id' => $obligation->id,
        'motif' => 'Réduction de revenus établie par les pièces justificatives.',
        'type_exoneration' => 'partielle',
        'montant_exonere' => 250,
        'date_demande' => today(),
        'demande_par' => $contributor->id,
    ]);
    $exonerationId = $exoneration->id;

    $this->actingAs($municipalManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/approve")
        ->assertOk();

    $this->actingAs($financeManager, 'sanctum')
        ->postJson("/api/exonerations/{$exonerationId}/register-in-ledger")
        ->assertOk();

    $obligation->refresh();
    expect((float) $obligation->reste_a_payer)->toBe(750.0);
    $this->assertDatabaseHas('obligations', [
        'id' => $obligation->id,
        'montant_exonere' => 250,
        'statut' => 'a_payer',
    ]);
});

test('contributors can preview and download their own request PDF but cannot access another request', function () {
    seedExonerationFlowPermissions();
    Storage::fake('local');
    $owner = exonerationFlowUser('contribuables', 'exoneration-document-owner@example.test');
    $otherContributor = exonerationFlowUser('contribuables', 'exoneration-document-other@example.test');
    $obligation = exonerationFlowObligation($owner, 800);

    $requestResponse = $this->actingAs($owner, 'sanctum')
        ->postJson('/api/exonerations', [
            'obligation_id' => $obligation->id,
            'motif' => 'Mes revenus ne permettent plus de régler cette taxe.',
        ])
        ->assertCreated();
    $exonerationId = $requestResponse->json('exoneration.id');

    $this->actingAs($owner, 'sanctum')
        ->get("/api/exonerations/{$exonerationId}/document")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    $this->actingAs($owner, 'sanctum')
        ->get("/api/exonerations/{$exonerationId}/document/download")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');

    $this->actingAs($otherContributor, 'sanctum')
        ->get("/api/exonerations/{$exonerationId}/document")
        ->assertNotFound();

    $this->actingAs($otherContributor, 'sanctum')
        ->get("/api/exonerations/{$exonerationId}/document/download")
        ->assertNotFound();
});

test('contributors can generate a PDF for an older request without a saved document', function () {
    seedExonerationFlowPermissions();
    Storage::fake('local');
    $owner = exonerationFlowUser('contribuables', 'exoneration-legacy-document-owner@example.test');
    $obligation = exonerationFlowObligation($owner, 800);
    $exoneration = Exoneration::create([
        'obligation_id' => $obligation->id,
        'motif' => 'Mes revenus ne permettent plus de régler cette taxe.',
        'type_exoneration' => 'total',
        'montant_exonere' => 800,
        'date_demande' => today(),
        'demande_par' => $owner->id,
    ]);

    $this->actingAs($owner, 'sanctum')
        ->postJson("/api/exonerations/{$exoneration->id}/document")
        ->assertOk()
        ->assertJsonPath('document_available', true);

    $documentPath = "contribuables/{$owner->id}/exonerations/demande-{$exoneration->id}.pdf";
    Storage::disk('local')->assertExists($documentPath);
    $this->assertDatabaseHas('exonerations', [
        'id' => $exoneration->id,
        'document_path' => $documentPath,
    ]);

    $this->actingAs($owner, 'sanctum')
        ->get("/api/exonerations/{$exoneration->id}/document/download")
        ->assertOk()
        ->assertHeader('content-type', 'application/pdf');
});

test('overdue obligations notify their taxpayer once and respect notification preferences', function () {
    $taxpayer = exonerationFlowUser('contribuables', 'late-enabled@example.test');
    $lateObligation = exonerationFlowObligation(
        $taxpayer,
        500,
        today()->subDays(2)->toDateString()
    );

    $partiallyExoneratedTaxpayer = exonerationFlowUser(
        'contribuables',
        'late-partial-exemption@example.test'
    );
    $partiallyExoneratedObligation = exonerationFlowObligation(
        $partiallyExoneratedTaxpayer,
        400,
        today()->subDays(2)->toDateString()
    );
    $partiallyExoneratedObligation->update([
        'montant_exonere' => 100,
        'statut' => 'partiellement_exoneree',
    ]);

    $mutedTaxpayer = exonerationFlowUser('contribuables', 'late-muted@example.test');
    $mutedObligation = exonerationFlowObligation(
        $mutedTaxpayer,
        300,
        today()->subDays(1)->toDateString()
    );
    UserNotificationSetting::create([
        'user_id' => $mutedTaxpayer->id,
        'preferences' => ['overdue' => false],
    ]);

    $futureTaxpayer = exonerationFlowUser('contribuables', 'late-future@example.test');
    $futureObligation = exonerationFlowObligation(
        $futureTaxpayer,
        200,
        today()->addDays(1)->toDateString()
    );

    $paidTaxpayer = exonerationFlowUser('contribuables', 'late-paid@example.test');
    $paidObligation = exonerationFlowObligation(
        $paidTaxpayer,
        100,
        today()->subDays(3)->toDateString()
    );
    $paidObligation->update([
        'montant_paye' => 100,
        'statut' => 'payee',
    ]);

    Artisan::call('obligations:notify-overdue');
    Artisan::call('obligations:notify-overdue');

    $this->assertDatabaseHas('obligations', [
        'id' => $lateObligation->id,
        'statut' => 'en_retard',
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $mutedObligation->id,
        'statut' => 'en_retard',
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $partiallyExoneratedObligation->id,
        'statut' => 'en_retard',
    ]);
    $this->assertDatabaseHas('obligations', [
        'id' => $futureObligation->id,
        'statut' => 'a_payer',
    ]);
    $this->assertDatabaseCount('notifications', 2);
    expect($taxpayer->notifications()->first()->data)
        ->toMatchArray([
            'type' => 'obligation.overdue',
            'obligation_id' => $lateObligation->id,
        ]);
});
