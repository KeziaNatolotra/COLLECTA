<?php

namespace Database\Seeders;

use App\Models\Role;
use Illuminate\Database\Seeder;

class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            [
                'nom' => 'administrateur',
                'description' => 'Administrateur du système',
                'is_active' => true,
            ],
            [
                'nom' => 'responsable_financière',
                'description' => 'Responsable des opérations financières et fiscales',
                'is_active' => true,
            ],
            [
                'nom' => 'responsable_commune',
                'description' => 'Responsable de la gestion communale',
                'is_active' => true,
            ],
            [
                'nom' => 'agent_collecteur',
                'description' => 'Agent chargé de la collecte et du contrôle sur le terrain',
                'is_active' => true,
            ],
            [
                'nom' => 'contribuables',
                'description' => 'Utilisateur contribuables',
                'is_active' => true,
            ],
        ];

        foreach ($roles as $role) {
            Role::updateOrCreate(
                ['nom' => $role['nom']],
                [
                    'description' => $role['description'],
                    'is_active' => $role['is_active'],
                ]
            );
        }
    }
}