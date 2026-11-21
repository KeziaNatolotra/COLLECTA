<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class RolePermissionSeeder extends Seeder
{
    /**
     * Rôles obligatoires (doivent exister dans la table roles).
     */
    private const REQUIRED_ROLES = [
        'administrateur',
        'responsable_commune',
        'responsable_financière',
        'agent_collecteur',
        'contribuables',
    ];

    public function run(): void
    {
        $roles = DB::table('roles')->pluck('id', 'nom');
        $permissions = DB::table('permissions')->pluck('id', 'nom');

        foreach (self::REQUIRED_ROLES as $roleName) {
            if (! isset($roles[$roleName])) {
                throw new \RuntimeException(
                    "Le rôle '{$roleName}' n'existe pas dans la table roles."
                );
            }
        }

        DB::transaction(function () use ($roles, $permissions) {

            // =================================================
            // ADMINISTRATEUR : toutes les permissions
            // (utilisateurs, rôles/permissions, contribuables,
            //  paramètres, rapports, notifications, tableau de bord)
            // =================================================
            $this->syncAllPermissions($roles['administrateur'], $permissions);

            // =================================================
            // RESPONSABLE FINANCIÈRE
            // Tableau de bord, paiements, taxes et redevances,
            // journal d'audit, obligations fiscales, périodicités,
            // échéances, reçus, recettes, rapports financiers
            // =================================================
            $this->syncPermissions($roles['responsable_financière'], [

                // Tableau de bord
                'dashboard.view',

                // Contribuables
                'contribuables.view',
                'contribuables.edit',
                'contribuables.deactivate',

                // QR Codes
                'qr.generate',
                'qr.view',
                'qr.verify',
                'qr.deactivate',

                // Taxes et redevances
                'taxes.create',
                'taxes.view',
                'taxes.edit',
                'taxes.activate',
                'taxes.deactivate',
                'taxes.delete',

                // Périodicités
                'periodicites.create',
                'periodicites.view',
                'periodicites.edit',
                'periodicites.activate',
                'periodicites.deactivate',

                // Affectations
                'affectations.create',
                'affectations.view',
                'affectations.edit',
                'affectations.activate',
                'affectations.deactivate',

                // Obligations fiscales
                'obligations.generate',
                'obligations.view',
                'obligations.cancel',
                'obligations.control',

                // Échéances
                'echeances.view',

                // Exonérations
                'exonerations.view',
                'exonerations.post',

                // Paiements
                'paiements.view',
                'paiements.verify',

                // Transactions
                'transactions.supervise',
                'transactions.view',
                'transactions.verify',
                'transactions.anomalies',

                // Reçus
                'recus.generate',
                'recus.view',
                'recus.verify',
                'recus.print',
                'recus.download',

                // Recettes
                'recettes.view',

                // Contrôles
                'controles.supervise',
                'controles.view',
                'controles.analyze',

                // Agents
                'agents.create',
                'agents.view',
                'agents.edit',
                'agents.assign_zone',
                'agents.deactivate',

                // Rapports financiers
                'rapports.generate',
                'rapports.view',
                'rapports.export',

                // Journal d'audit
                'audit.view',

                // Notifications
                'notifications.view',
                'notifications.configure',

                // Profil
                'profile.view',
                'profile.edit',
            ], $permissions);

            // =================================================
            // RESPONSABLE COMMUNE
            // Tableau de bord, suivi des opérations de collecte,
            // agents collecteurs, exonérations, recettes
            // communales, paiements, contribuables, zones et
            // emplacements, rapports, taxes, obligations fiscales
            // =================================================
            $this->syncPermissions($roles['responsable_commune'], [

                // Tableau de bord
                'dashboard.view',

                // Suivi des opérations de collecte
                'collectes.view',
                'collectes.supervise',

                // Contribuables
                'contribuables.create',
                'contribuables.view',
                'contribuables.edit',
                'contribuables.deactivate',

                // Types de contribuables
                'types_contribuables.create',
                'types_contribuables.view',
                'types_contribuables.edit',
                'types_contribuables.deactivate',

                // QR Codes
                'qr.generate',
                'qr.view',
                'qr.verify',

                // Taxes et redevances (consultation)
                'taxes.view',

                // Affectations
                'affectations.create',
                'affectations.view',
                'affectations.edit',
                'affectations.activate',
                'affectations.deactivate',

                // Obligations fiscales
                'obligations.generate',
                'obligations.view',
                'obligations.cancel',
                'obligations.control',

                // Exonérations (suivi)
                'exonerations.view',
                'exonerations.review',

                // Paiements
                'paiements.view',
                'paiements.verify',

                // Transactions
                'transactions.view',

                // Recettes communales
                'recettes.view',

                // Reçus
                'recus.view',
                'recus.verify',

                // Contrôles
                'controles.view',

                // Agents collecteurs
                'agents.view',
                'agents.edit',
                'agents.assign_zone',
                'agents.deactivate',

                // Zones
                'zones.create',
                'zones.view',
                'zones.edit',
                'zones.deactivate',

                // Fokontany
                'fokontany.create',
                'fokontany.view',
                'fokontany.edit',
                'fokontany.deactivate',

                // Marchés
                'marches.create',
                'marches.view',
                'marches.edit',
                'marches.deactivate',

                // Emplacements
                'emplacements.create',
                'emplacements.view',
                'emplacements.edit',
                'emplacements.deactivate',

                // Rapports
                'rapports.generate',
                'rapports.view',
                'rapports.export',

                // Notifications
                'notifications.view',
                'notifications.configure',

                // Profil
                'profile.view',
                'profile.edit',
            ], $permissions);

            // =================================================
            // AGENT COLLECTEUR
            // Statistiques financières, échéances, rapports,
            // montants, opérations de collecte, scan QR,
            // mode hors connexion, synchronisation, zone
            // d'affectation, contrôles terrain
            // =================================================
            $this->syncPermissions($roles['agent_collecteur'], [

                // Statistiques financières
                'statistiques.view',

                // Échéances
                'echeances.view',

                // Contribuables
                'contribuables.view',

                // QR Codes
                'qr.view',
                'qr.verify',

                // Obligations
                'obligations.view',

                // Opérations de collecte et montants
                'collectes.view',
                'collectes.register',

                // Paiements
                'paiements.view',

                // Reçus
                'recus.view',
                'recus.verify',

                // Zone d'affectation
                'zones.view',

                // Contrôles terrain
                'controles.view',
                'controles.register',

                // Rapports
                'rapports.view',

                // Notifications
                'notifications.view',
                'notifications.configure',

                // Hors connexion et synchronisation
                'offline.sync',

                // Historique
                'history.view',

                // Profil
                'profile.view',
                'profile.edit',
            ], $permissions);

            // =================================================
            // CONTRIBUABLE
            // Notifications, paiement autorisé, reçus, QR,
            // obligations, demande d'exonération, profil
            // =================================================
            $this->syncPermissions($roles['contribuables'], [

                // Profil
                'profile.view',
                'profile.edit',

                // QR Code
                'qr.view',

                // Taxes
                'taxes.view',

                // Obligations
                'obligations.view',

                // Exonérations
                'exonerations.view',
                'exonerations.request',

                // Paiements
                'paiements.view',
                'paiements.initiate',

                // Transactions
                'transactions.view',

                // Reçus
                'recus.view',
                'recus.download',

                // Notifications
                'notifications.view',
                'notifications.configure',

                // Historique
                'history.view',
            ], $permissions);
        });

        $this->command?->info(
            'Les permissions des rôles ont été configurées avec succès.'
        );
    }

    /**
     * Donner toutes les permissions à un rôle.
     */
    private function syncAllPermissions(int $roleId, Collection $permissions): void
    {
        $this->replaceRolePermissions($roleId, $permissions->values()->all());
    }

    /**
     * Synchroniser les permissions d'un rôle à partir de leurs noms.
     */
    private function syncPermissions(
        int $roleId,
        array $permissionNames,
        Collection $permissions
    ): void {
        $ids = [];

        foreach (array_unique($permissionNames) as $permissionName) {
            if (! isset($permissions[$permissionName])) {
                $this->command?->warn(
                    "Permission inexistante : {$permissionName}"
                );

                continue;
            }

            $ids[] = $permissions[$permissionName];
        }

        $this->replaceRolePermissions($roleId, $ids);
    }

    /**
     * Remplace les permissions d'un rôle (une seule requête d'insertion).
     */
    private function replaceRolePermissions(int $roleId, array $permissionIds): void
    {
        DB::table('role_permissions')->where('role_id', $roleId)->delete();

        $now = now();

        $rows = array_map(fn ($permissionId) => [
            'role_id' => $roleId,
            'permission_id' => $permissionId,
            'created_at' => $now,
            'updated_at' => $now,
        ], $permissionIds);

        if ($rows !== []) {
            DB::table('role_permissions')->insert($rows);
        }
    }
}