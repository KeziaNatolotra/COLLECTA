<?php

use Illuminate\Support\Facades\Schema;

test('paiements obligation foreign key is added after obligations are created', function () {
    $foreignKey = collect(Schema::getForeignKeys('paiements'))
        ->first(fn (array $foreignKey): bool => $foreignKey['columns'] === ['obligation_id']);

    expect($foreignKey)->toMatchArray([
        'foreign_table' => 'obligations',
        'foreign_columns' => ['id'],
    ]);
});
