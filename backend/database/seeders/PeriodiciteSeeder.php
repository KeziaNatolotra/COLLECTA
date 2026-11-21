<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Periodicite;

class PeriodiciteSeeder extends Seeder
{
    public function run(): void
    {
        $periodicites = [
            ['code' => 'journaliere', 'libelle' => 'Journalière', 'frequence' => 'journaliere'],
            ['code' => 'hebdomadaire', 'libelle' => 'Hebdomadaire', 'frequence' => 'hebdomadaire'],
            ['code' => 'mensuelle', 'libelle' => 'Mensuelle', 'frequence' => 'mensuelle'],
            ['code' => 'trimestrielle', 'libelle' => 'Trimestrielle', 'frequence' => 'trimestrielle'],
            ['code' => 'semestrielle', 'libelle' => 'Semestrielle', 'frequence' => 'semestrielle'],
            ['code' => 'annuelle', 'libelle' => 'Annuelle', 'frequence' => 'annuelle'],
            ['code' => 'ponctuelle', 'libelle' => 'Ponctuelle', 'frequence' => 'ponctuelle'],
            ['code' => 'personnalisee', 'libelle' => 'Personnalisée', 'frequence' => 'personnalisee'],
        ];

        foreach ($periodicites as $p) {
            Periodicite::updateOrCreate(
                ['code' => $p['code']],
                $p + ['is_active' => true]
            );
        }
    }
}