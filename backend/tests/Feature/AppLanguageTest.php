<?php

use Illuminate\Support\Facades\Route;

test('the request language selects Malagasy or French for the backend response', function () {
    Route::get('/language-test', fn () => response()->json([
        'locale' => app()->getLocale(),
        'required' => __('validation.required', ['attribute' => 'Anarana']),
        'auth_failed' => __('auth.failed'),
        'password_reset' => __('passwords.reset'),
    ]));

    $this->getJson('/language-test', ['X-App-Language' => 'mg'])
        ->assertOk()
        ->assertJsonPath('locale', 'mg')
        ->assertJsonPath('required', 'Ilaina ny Anarana.')
        ->assertJsonPath('auth_failed', 'Tsy mifanaraka amin’ny firaketana ny mombamomba nampidirina.')
        ->assertJsonPath('password_reset', 'Nohavaozina ny teny miafinao.');

    $this->getJson('/language-test', ['X-App-Language' => 'fr'])
        ->assertOk()
        ->assertJsonPath('locale', 'fr')
        ->assertJsonPath('required', 'Le champ Anarana est obligatoire.')
        ->assertJsonPath('auth_failed', 'Ces identifiants ne correspondent pas à nos enregistrements.')
        ->assertJsonPath('password_reset', 'Votre mot de passe a été réinitialisé.');
});

test('unsupported request languages use the configured Malagasy default', function () {
    config(['app.locale' => 'mg']);
    Route::get('/language-test-default', fn () => response()->json([
        'locale' => app()->getLocale(),
    ]));

    $this->getJson('/language-test-default', ['X-App-Language' => 'en'])
        ->assertOk()
        ->assertJsonPath('locale', 'mg');
});

test('a request language does not leak into the following request', function () {
    config(['app.locale' => 'fr']);
    Route::get('/language-test-isolation', fn () => response()->json([
        'locale' => app()->getLocale(),
    ]));

    $this->getJson('/language-test-isolation', ['X-App-Language' => 'mg'])
        ->assertOk()
        ->assertJsonPath('locale', 'mg');

    $this->getJson('/language-test-isolation')
        ->assertOk()
        ->assertJsonPath('locale', 'fr');
});
