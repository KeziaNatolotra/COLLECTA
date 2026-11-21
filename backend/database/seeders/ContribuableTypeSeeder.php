<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ContribuableTypeSeeder extends Seeder
{
    public function run(): void
    {
        $types = [
            [
                'nom' => 'Particulier',
            ],
            [
                'nom' => 'Entreprise',
            ],
            [
                'nom' => 'Commerçant',
            ],
            [
                'nom' => 'Association',
            ],
            [
                'nom' => 'Autre',
            ],
        ];

        foreach ($types as $type) {
            DB::table('contribuables_types')->updateOrInsert(
                ['nom' => $type['nom']],
                ['updated_at' => now(), 'created_at' => now()]
            );
        }
    }
}