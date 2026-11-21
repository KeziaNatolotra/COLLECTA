<?php

it('returns a successful API health response', function () {
    $this->getJson('/api/test')
        ->assertOk()
        ->assertJsonPath('message', 'API fonctionne');
});
