<?php

use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('user list is ordered alphabetically by name', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    User::create([
        'nom' => 'Zèbre',
        'prenom' => 'Zoé',
        'email' => 'zebra-order@example.test',
        'password' => 'password',
        'role' => 'responsable_commune',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-order@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    User::create([
        'nom' => 'Alpha',
        'prenom' => 'Aline',
        'email' => 'alpha-order@example.test',
        'password' => 'password',
        'role' => 'responsable_commune',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->getJson('/api/users')
        ->assertOk()
        ->assertJsonPath('users.0.nom', 'Admin')
        ->assertJsonPath('users.0.reference', 'CTL-AD-00001')
        ->assertJsonPath('users.1.nom', 'Alpha')
        ->assertJsonPath('users.2.nom', 'Zèbre');
});

test('administrator creates users with role-specific sequential references', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-user-create@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $users = [
        [
            'email' => 'second-admin@example.test',
            'role' => 'administrateur',
            'reference' => 'CTL-AD-00002',
        ],
        [
            'email' => 'jean.rabe@example.test',
            'role' => 'responsable_commune',
            'reference' => 'CTL-RC-00001',
        ],
        [
            'email' => 'finance-one@example.test',
            'role' => 'responsable_financière',
            'reference' => 'CTL-RF-00001',
        ],
        [
            'email' => 'commune-two@example.test',
            'role' => 'responsable_commune',
            'reference' => 'CTL-RC-00002',
        ],
        [
            'email' => 'finance-two@example.test',
            'role' => 'responsable_financière',
            'reference' => 'CTL-RF-00002',
        ],
    ];

    foreach ($users as $user) {
        $response = $this->actingAs($administrator, 'sanctum')
            ->postJson('/api/users', [
                'nom' => 'Jean',
                'prenom' => 'Rabe',
                'email' => $user['email'],
                'password' => 'password123',
                'password_confirmation' => 'password123',
                'role' => $user['role'],
                'reference' => 'REFERENCE-MANUELLE',
                'is_active' => true,
            ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', $user['email'])
            ->assertJsonPath('user.role', $user['role'])
            ->assertJsonPath('user.reference', $user['reference']);

        $this->assertDatabaseHas('users', [
            'email' => $user['email'],
            'role' => $user['role'],
            'reference' => $user['reference'],
        ]);
    }
});

test('administrator receives a validation error for an unsupported role', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-invalid-role@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/users', [
            'nom' => 'Jean',
            'prenom' => 'Rabe',
            'email' => 'jean.invalid-role@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'admin',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('role');

    $this->assertDatabaseMissing('users', [
        'email' => 'jean.invalid-role@example.test',
    ]);
});

test('administrator cannot create contributors through generic user creation', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-contributor-create@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/users', [
            'nom' => 'Jean',
            'prenom' => 'Rabe',
            'email' => 'generic-contributor@example.test',
            'password' => 'password123',
            'password_confirmation' => 'password123',
            'role' => 'contribuables',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('role');

    $this->assertDatabaseMissing('users', [
        'email' => 'generic-contributor@example.test',
    ]);
});

test('administrator receives a clear French message when the password is too short', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-short-password@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->postJson('/api/users', [
            'nom' => 'Jean',
            'prenom' => 'Rabe',
            'email' => 'jean.short-password@example.test',
            'password' => 'court',
            'password_confirmation' => 'court',
            'role' => 'contribuables',
        ])
        ->assertUnprocessable()
        ->assertJsonPath(
            'errors.password.0',
            'Le mot de passe doit contenir au moins 8 caractères.',
        );

    $this->assertDatabaseMissing('users', [
        'email' => 'jean.short-password@example.test',
    ]);
});

test('administrator cannot change another user password through user management', function () {
    Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur pour le test',
        'is_active' => true,
    ]);

    $administrator = User::create([
        'nom' => 'Admin',
        'prenom' => 'Test',
        'email' => 'admin-no-password-change@example.test',
        'password' => 'password',
        'role' => 'administrateur',
        'is_active' => true,
    ]);

    $user = User::create([
        'nom' => 'Jean',
        'prenom' => 'Rabe',
        'email' => 'user-no-password-change@example.test',
        'password' => 'original-password',
        'role' => 'responsable_commune',
        'is_active' => true,
    ]);

    $this->actingAs($administrator, 'sanctum')
        ->putJson("/api/users/{$user->id}", [
            'nom' => 'Jean',
            'prenom' => 'Rabe',
            'email' => $user->email,
            'role' => 'responsable_commune',
            'password' => 'administrator-password',
            'password_confirmation' => 'administrator-password',
        ])
        ->assertOk();

    expect(Hash::check('original-password', $user->fresh()->password))->toBeTrue();
    expect(Hash::check('administrator-password', $user->fresh()->password))->toBeFalse();
});
