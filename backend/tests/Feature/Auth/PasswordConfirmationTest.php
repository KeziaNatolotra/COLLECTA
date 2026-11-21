<?php

test('guests cannot update an account password', function () {
    $this->putJson('/api/change-password', [
        'current_password' => 'password',
        'password' => 'new-password',
        'password_confirmation' => 'new-password',
    ])->assertUnauthorized();
});
