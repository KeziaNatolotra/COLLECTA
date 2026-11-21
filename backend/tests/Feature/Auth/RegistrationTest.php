<?php

test('public account registration is not available', function () {
    $this->postJson('/api/register', [
        'nom' => 'Test',
        'prenom' => 'User',
        'email' => 'public-registration@example.test',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertNotFound();

    $this->assertDatabaseMissing('users', [
        'email' => 'public-registration@example.test',
    ]);
});
