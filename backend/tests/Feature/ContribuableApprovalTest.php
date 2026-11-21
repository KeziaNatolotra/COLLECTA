<?php

use App\Models\Contribuable;
use App\Models\ContribuableType;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

function createApprovalTestUser(string $email, string $role): User
{
    return User::create([
        'nom' => 'Test',
        'prenom' => 'Utilisateur',
        'email' => $email,
        'password' => 'password',
        'role' => $role,
        'is_active' => true,
    ]);
}

function grantApprovalTestPermission(User $user, string $permission): void
{
    $role = Role::create([
        'nom' => $user->role,
        'description' => 'Rôle de test',
        'is_active' => true,
    ]);

    DB::table('permissions')->insertOrIgnore([
        'nom' => $permission,
        'description' => $permission,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $permissionId = DB::table('permissions')
        ->where('nom', $permission)
        ->value('id');

    $role->permissions()->attach($permissionId);
}

function createApprovalTestProfile(User $user): Contribuable
{
    $type = ContribuableType::create([
        'nom' => 'Type test',
        'description' => 'Type de contribuable utilisé par les tests',
    ]);

    return Contribuable::create([
        'user_id' => $user->id,
        'reference' => 'REF-'.$user->id,
        'contribuables_type_id' => $type->id,
        'telephone' => '0340000000',
    ]);
}

function validContribuableChange(string $reference, int $typeId): array
{
    return [
        'reference' => $reference,
        'raison_sociale' => null,
        'cin' => null,
        'nif' => null,
        'stat' => null,
        'telephone' => '0341111111',
        'adresse' => 'Nouvelle adresse',
        'fokontany_id' => null,
        'contribuables_type_id' => $typeId,
        'zone_id' => null,
        'marche_id' => null,
        'activite' => null,
        'emplacement' => null,
        'date_inscription' => null,
        'statut' => 'actif',
    ];
}

test('contributor list is ordered alphabetically by name', function () {
    $type = ContribuableType::create([
        'nom' => 'Type pour le tri',
        'description' => 'Type utilisé pour vérifier le tri des contribuables.',
    ]);

    $zebra = createApprovalTestUser('zebra-contributor-order@example.test', 'contribuables');
    $zebra->update(['nom' => 'Zèbre', 'prenom' => 'Zoé']);
    Contribuable::create([
        'user_id' => $zebra->id,
        'reference' => 'REF-SORT-'.$zebra->id,
        'contribuables_type_id' => $type->id,
        'telephone' => '0340000001',
    ]);

    $alpha = createApprovalTestUser('alpha-contributor-order@example.test', 'contribuables');
    $alpha->update(['nom' => 'Alpha', 'prenom' => 'Aline']);
    Contribuable::create([
        'user_id' => $alpha->id,
        'reference' => 'REF-SORT-'.$alpha->id,
        'contribuables_type_id' => $type->id,
        'telephone' => '0340000002',
    ]);

    $responsable = createApprovalTestUser('responsable-contributor-order@example.test', 'responsable_commune');
    grantApprovalTestPermission($responsable, 'contribuables.view');

    $this->actingAs($responsable, 'sanctum')
        ->getJson('/api/contribuables')
        ->assertOk()
        ->assertJsonPath('contribuables.0.nom', 'Alpha')
        ->assertJsonPath('contribuables.1.nom', 'Zèbre');
});

test('responsable commune can save a suspended contributor status', function () {
    $contributor = createApprovalTestUser('contributor-suspended@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-suspended@example.test', 'responsable_commune');
    $changes = validContribuableChange(
        'REF-SUSPENDED',
        $profile->contribuables_type_id,
    );
    $changes['statut'] = 'suspendu';

    $response = $this->actingAs($responsable, 'sanctum')
        ->putJson('/api/contribuables/'.$contributor->id, $changes);

    $response->assertOk()
        ->assertJsonPath('contribuable.contribuable.statut', 'suspendu');
    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'statut' => 'suspendu',
    ]);
});

test('contribuable changes remain pending until responsable commune approval', function () {
    $contributor = createApprovalTestUser('contributor-approval@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-pending-notification@example.test', 'responsable_commune');

    $response = $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', validContribuableChange(
            'REF-PROPOSED',
            $profile->contribuables_type_id
        ));

    $response->assertAccepted()
        ->assertJsonPath('pending_approval', true);

    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'reference' => 'REF-'.$contributor->id,
        'telephone' => '0340000000',
    ]);
    $this->assertDatabaseHas('contribuable_change_requests', [
        'user_id' => $contributor->id,
        'status' => 'pending',
    ]);

    $requestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->assertDatabaseHas('notifications', [
        'notifiable_type' => User::class,
        'notifiable_id' => $responsable->id,
    ]);

    $this->assertSame(
        (int) $requestId,
        $responsable->notifications()->first()->data['change_request_id']
    );
    $this->assertSame('pending', $responsable->notifications()->first()->data['status']);
});

test('surface and unit profile changes are applied only after approval', function () {
    $contributor = createApprovalTestUser('contributor-calculation-base@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-calculation-base@example.test', 'responsable_commune');

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', [
            ...validContribuableChange('REF-CALC-PROPOSED', $profile->contribuables_type_id),
            'surface' => 4.5,
            'nombre_unites' => 3,
        ])
        ->assertAccepted()
        ->assertJsonPath('pending_approval', true);

    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'surface' => null,
        'nombre_unites' => null,
    ]);

    $changeRequestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuable-change-requests/'.$changeRequestId.'/approve')
        ->assertOk();

    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'surface' => 4.5,
        'nombre_unites' => 3,
    ]);
});

test('contribuable cannot edit another contributor dossier', function () {
    $contributor = createApprovalTestUser('contributor-own@example.test', 'contribuables');
    $otherContributor = createApprovalTestUser('contributor-other@example.test', 'contribuables');
    $profile = createApprovalTestProfile($otherContributor);

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/contribuables/'.$otherContributor->id, validContribuableChange(
            'REF-ATTACK',
            $profile->contribuables_type_id
        ))
        ->assertForbidden();

    $this->assertDatabaseMissing('contribuable_change_requests', [
        'user_id' => $otherContributor->id,
    ]);
    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'reference' => 'REF-'.$otherContributor->id,
    ]);
});

test('responsable commune can approve a pending contributor change', function () {
    $contributor = createApprovalTestUser('contributor-approved@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-approval@example.test', 'responsable_commune');

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', validContribuableChange(
            'REF-APPROVED',
            $profile->contribuables_type_id
        ))
        ->assertAccepted();

    $requestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuable-change-requests/'.$requestId.'/approve')
        ->assertOk()
        ->assertJsonPath('message', 'La modification a été approuvée.');

    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'reference' => 'REF-'.$contributor->id,
        'telephone' => '0341111111',
    ]);
    $this->assertDatabaseHas('contribuable_change_requests', [
        'id' => $requestId,
        'status' => 'approved',
        'reviewed_by' => $responsable->id,
    ]);

    $approvalNotification = $contributor->notifications()->first();
    expect($approvalNotification->data)
        ->toMatchArray([
            'title' => 'Modification approuvée',
            'status' => 'approved',
            'change_request_id' => (int) $requestId,
        ]);
});

test('contributor account profile changes also require approval', function () {
    $contributor = createApprovalTestUser('contributor-account-change@example.test', 'contribuables');
    createApprovalTestProfile($contributor);
    grantApprovalTestPermission($contributor, 'profile.edit');
    $responsable = createApprovalTestUser('responsable-account-review@example.test', 'responsable_commune');

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/profile', [
            'nom' => 'Nom proposé',
            'prenom' => 'Prénom proposé',
            'email' => 'proposed-email@example.test',
        ])
        ->assertAccepted()
        ->assertJsonPath('pending_approval', true);

    $this->assertDatabaseHas('users', [
        'id' => $contributor->id,
        'nom' => 'Test',
        'email' => 'contributor-account-change@example.test',
    ]);

    $requestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuable-change-requests/'.$requestId.'/approve')
        ->assertOk();

    $this->assertDatabaseHas('users', [
        'id' => $contributor->id,
        'nom' => 'Nom proposé',
        'email' => 'proposed-email@example.test',
    ]);
});

test('only responsable commune can create a contributor profile', function () {
    $contributor = createApprovalTestUser('creator-contributor@example.test', 'contribuables');
    $initialContributor = createApprovalTestUser('initial-reference@example.test', 'contribuables');
    $initialProfile = Contribuable::create([
        'user_id' => $initialContributor->id,
    ]);
    expect($initialProfile->reference)->toBe('CLT-C-0001');

    $legacyContributor = createApprovalTestUser('legacy-reference@example.test', 'contribuables');
    Contribuable::create([
        'user_id' => $legacyContributor->id,
        'reference' => 'CLT-C-00001',
    ]);
    $previouslyGeneratedContributor = createApprovalTestUser('previously-generated@example.test', 'contribuables');
    Contribuable::create([
        'user_id' => $previouslyGeneratedContributor->id,
        'reference' => 'CLT-C-0012',
    ]);
    $type = ContribuableType::create([
        'nom' => 'Type création',
        'description' => 'Type de création utilisé par les tests',
    ]);

    $this->actingAs($contributor, 'sanctum')
        ->postJson('/api/contribuables', [
            'nom' => 'Nouveau',
            'email' => 'new-contributor@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'reference' => 'REF-NEW',
            'contribuables_type_id' => $type->id,
        ])
        ->assertForbidden();

    $this->assertDatabaseMissing('users', [
        'email' => 'new-contributor@example.test',
    ]);

    $responsable = createApprovalTestUser('responsable-creator@example.test', 'responsable_commune');
    grantApprovalTestPermission($responsable, 'contribuables.create');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuables', [
            'nom' => 'Nouveau',
            'prenom' => 'Contribuable',
            'email' => 'new-contributor@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'reference' => 'REF-NEW',
            'contribuables_type_id' => $type->id,
        ])
        ->assertCreated()
        ->assertJsonPath('contribuable.contribuable.reference', 'CLT-C-0013');

    $this->assertDatabaseHas('contribuables', [
        'user_id' => User::where('email', 'new-contributor@example.test')->value('id'),
        'reference' => 'CLT-C-0013',
    ]);

    $finance = createApprovalTestUser('finance-creator@example.test', 'responsable_financière');
    grantApprovalTestPermission($finance, 'contribuables.create');

    $this->actingAs($finance, 'sanctum')
        ->postJson('/api/contribuables', [
            'nom' => 'Interdit',
            'prenom' => 'Finance',
            'email' => 'finance-created@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'reference' => 'REF-FINANCE',
            'contribuables_type_id' => $type->id,
        ])
        ->assertForbidden();

    $this->assertDatabaseMissing('users', [
        'email' => 'finance-created@example.test',
    ]);
});

test('contributor receives a conflict when another profile change is pending', function () {
    $contributor = createApprovalTestUser('contributor-one-pending@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', validContribuableChange(
            'REF-PENDING-1',
            $profile->contribuables_type_id
        ))
        ->assertAccepted();

    $this->putJson('/api/me/contribuable', validContribuableChange(
        'REF-PENDING-2',
        $profile->contribuables_type_id
    ))->assertConflict();

    $this->assertDatabaseCount('contribuable_change_requests', 1);
});

test('responsable commune can reject a pending contributor change', function () {
    $contributor = createApprovalTestUser('contributor-rejected@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-reject@example.test', 'responsable_commune');

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', validContribuableChange(
            'REF-REJECTED',
            $profile->contribuables_type_id
        ))
        ->assertAccepted();

    $requestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuable-change-requests/'.$requestId.'/reject', [
            'rejection_reason' => 'Pièce justificative manquante',
        ])
        ->assertOk();

    $this->assertDatabaseHas('contribuables', [
        'id' => $profile->id,
        'reference' => 'REF-'.$contributor->id,
    ]);
    $this->assertDatabaseHas('contribuable_change_requests', [
        'id' => $requestId,
        'status' => 'rejected',
        'rejection_reason' => 'Pièce justificative manquante',
    ]);

    $rejectionNotification = $contributor->notifications()->first();
    expect($rejectionNotification->data)
        ->toMatchArray([
            'title' => 'Modification refusée',
            'message' => 'Votre demande de modification a été refusée : Pièce justificative manquante',
            'status' => 'rejected',
            'change_request_id' => (int) $requestId,
        ]);
});

test('responsable commune can reject a pending change without a reason', function () {
    $contributor = createApprovalTestUser('contributor-no-reason@example.test', 'contribuables');
    $profile = createApprovalTestProfile($contributor);
    $responsable = createApprovalTestUser('responsable-no-reason@example.test', 'responsable_commune');

    $this->actingAs($contributor, 'sanctum')
        ->putJson('/api/me/contribuable', validContribuableChange(
            'REF-NO-REASON',
            $profile->contribuables_type_id
        ))
        ->assertAccepted();

    $requestId = DB::table('contribuable_change_requests')
        ->where('user_id', $contributor->id)
        ->value('id');

    $this->actingAs($responsable, 'sanctum')
        ->postJson('/api/contribuable-change-requests/'.$requestId.'/reject')
        ->assertOk()
        ->assertJsonPath('message', 'La demande de modification a été rejetée.');

    $this->assertDatabaseHas('contribuable_change_requests', [
        'id' => $requestId,
        'status' => 'rejected',
        'rejection_reason' => null,
    ]);

    expect($contributor->notifications()->first()->data)
        ->toMatchArray([
            'title' => 'Modification refusée',
            'message' => 'Le responsable de la commune a refusé votre demande de modification.',
            'status' => 'rejected',
            'change_request_id' => (int) $requestId,
        ]);
});
