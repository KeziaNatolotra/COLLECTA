<?php

namespace Database\Seeders;

use App\Models\Permission;
use Illuminate\Database\Seeder;

class PermissionSeeder extends Seeder
{
    public function run(): void
    {
        Permission::upsert(
            [

                // =====================================================
                // UTILISATEURS
                // =====================================================
                [
                    'nom' => 'users.create',
                    'description' => 'Créer un utilisateur',
                    'is_active' => true,
                ],
                [
                    'nom' => 'users.view',
                    'description' => 'Consulter les utilisateurs',
                    'is_active' => true,
                ],
                [
                    'nom' => 'users.edit',
                    'description' => 'Modifier un utilisateur',
                    'is_active' => true,
                ],
                [
                    'nom' => 'users.deactivate',
                    'description' => 'Désactiver un utilisateur',
                    'is_active' => true,
                ],

                // =====================================================
                // RÔLES
                // =====================================================
                [
                    'nom' => 'roles.create',
                    'description' => 'Créer un rôle',
                    'is_active' => true,
                ],
                [
                    'nom' => 'roles.view',
                    'description' => 'Consulter les rôles',
                    'is_active' => true,
                ],
                [
                    'nom' => 'roles.edit',
                    'description' => 'Modifier un rôle',
                    'is_active' => true,
                ],
                [
                    'nom' => 'roles.delete',
                    'description' => 'Supprimer un rôle',
                    'is_active' => true,
                ],
                [
                    'nom' => 'roles.deactivate',
                    'description' => 'Désactiver un rôle',
                    'is_active' => true,
                ],

                // =====================================================
                // PERMISSIONS
                // =====================================================
                [
                    'nom' => 'permissions.view',
                    'description' => 'Consulter les permissions',
                    'is_active' => true,
                ],
                [
                    'nom' => 'permissions.manage',
                    'description' => 'Gérer les permissions',
                    'is_active' => true,
                ],

                // =====================================================
                // CONTRIBUABLES
                // =====================================================
                [
                    'nom' => 'contribuables.create',
                    'description' => 'Créer un contribuable',
                    'is_active' => true,
                ],
                [
                    'nom' => 'contribuables.view',
                    'description' => 'Consulter les contribuables',
                    'is_active' => true,
                ],
                [
                    'nom' => 'contribuables.edit',
                    'description' => 'Modifier un contribuable',
                    'is_active' => true,
                ],
                [
                    'nom' => 'contribuables.deactivate',
                    'description' => 'Désactiver un contribuable',
                    'is_active' => true,
                ],

                // =====================================================
                // TYPES DE CONTRIBUABLES
                // =====================================================
                [
                    'nom' => 'types_contribuables.create',
                    'description' => 'Créer un type de contribuable',
                    'is_active' => true,
                ],
                [
                    'nom' => 'types_contribuables.view',
                    'description' => 'Consulter les types de contribuables',
                    'is_active' => true,
                ],
                [
                    'nom' => 'types_contribuables.edit',
                    'description' => 'Modifier un type de contribuable',
                    'is_active' => true,
                ],
                [
                    'nom' => 'types_contribuables.deactivate',
                    'description' => 'Désactiver un type de contribuable',
                    'is_active' => true,
                ],

                // =====================================================
                // QR CODES
                // =====================================================
                [
                    'nom' => 'qr.generate',
                    'description' => 'Générer un QR code',
                    'is_active' => true,
                ],
                [
                    'nom' => 'qr.view',
                    'description' => 'Consulter un QR code',
                    'is_active' => true,
                ],
                [
                    'nom' => 'qr.verify',
                    'description' => 'Scanner et vérifier un QR code',
                    'is_active' => true,
                ],
                [
                    'nom' => 'qr.deactivate',
                    'description' => 'Désactiver un QR code',
                    'is_active' => true,
                ],

                // =====================================================
                // TAXES
                // =====================================================
                [
                    'nom' => 'taxes.create',
                    'description' => 'Créer une taxe',
                    'is_active' => true,
                ],
                [
                    'nom' => 'taxes.view',
                    'description' => 'Consulter les taxes',
                    'is_active' => true,
                ],
                [
                    'nom' => 'taxes.edit',
                    'description' => 'Modifier une taxe',
                    'is_active' => true,
                ],
                [
                    'nom' => 'taxes.activate',
                    'description' => 'Activer une taxe',
                    'is_active' => true,
                ],
                [
                    'nom' => 'taxes.deactivate',
                    'description' => 'Désactiver une taxe',
                    'is_active' => true,
                ],
                [
                    'nom' => 'taxes.delete',
                    'description' => 'Supprimer une taxe sans affectation ni obligation',
                    'is_active' => true,
                ],

                // =====================================================
                // PÉRIODICITÉS
                // =====================================================
                [
                    'nom' => 'periodicites.create',
                    'description' => 'Créer une périodicité',
                    'is_active' => true,
                ],
                [
                    'nom' => 'periodicites.view',
                    'description' => 'Consulter les périodicités',
                    'is_active' => true,
                ],
                [
                    'nom' => 'periodicites.edit',
                    'description' => 'Modifier une périodicité',
                    'is_active' => true,
                ],
                [
                    'nom' => 'periodicites.activate',
                    'description' => 'Activer une périodicité',
                    'is_active' => true,
                ],
                [
                    'nom' => 'periodicites.deactivate',
                    'description' => 'Désactiver une périodicité',
                    'is_active' => true,
                ],

                // =====================================================
                // AFFECTATIONS
                // =====================================================
                [
                    'nom' => 'affectations.create',
                    'description' => 'Créer une affectation',
                    'is_active' => true,
                ],
                [
                    'nom' => 'affectations.view',
                    'description' => 'Consulter les affectations',
                    'is_active' => true,
                ],
                [
                    'nom' => 'affectations.edit',
                    'description' => 'Modifier une affectation',
                    'is_active' => true,
                ],
                [
                    'nom' => 'affectations.activate',
                    'description' => 'Activer une affectation',
                    'is_active' => true,
                ],
                [
                    'nom' => 'affectations.deactivate',
                    'description' => 'Désactiver une affectation',
                    'is_active' => true,
                ],

                // =====================================================
                // OBLIGATIONS
                // =====================================================
                [
                    'nom' => 'obligations.generate',
                    'description' => 'Générer une obligation fiscale',
                    'is_active' => true,
                ],
                [
                    'nom' => 'obligations.view',
                    'description' => 'Consulter les obligations',
                    'is_active' => true,
                ],
                [
                    'nom' => 'obligations.cancel',
                    'description' => 'Annuler une obligation',
                    'is_active' => true,
                ],
                [
                    'nom' => 'obligations.control',
                    'description' => 'Contrôler une obligation',
                    'is_active' => true,
                ],
                [
                    'nom' => 'exonerations.view',
                    'description' => 'Consulter les demandes et écritures d’exonération',
                    'is_active' => true,
                ],
                [
                    'nom' => 'exonerations.request',
                    'description' => 'Demander une exonération',
                    'is_active' => true,
                ],
                [
                    'nom' => 'exonerations.review',
                    'description' => 'Approuver ou refuser une exonération',
                    'is_active' => true,
                ],
                [
                    'nom' => 'exonerations.post',
                    'description' => 'Inscrire une exonération dans le livre de comptes',
                    'is_active' => true,
                ],
                // =====================================================
                // PAIEMENTS
                // =====================================================
                [
                    'nom' => 'paiements.view',
                    'description' => 'Consulter les paiements',
                    'is_active' => true,
                ],
                [
                    'nom' => 'paiements.initiate',
                    'description' => 'Initier un paiement',
                    'is_active' => true,
                ],
                [
                    'nom' => 'paiements.verify',
                    'description' => 'Vérifier un paiement',
                    'is_active' => true,
                ],
                [
                    'nom' => 'collectes.view',
                    'description' => 'Consulter les obligations à encaisser dans les zones affectées',
                    'is_active' => true,
                ],
                [
                    'nom' => 'collectes.register',
                    'description' => 'Enregistrer un encaissement effectué sur le terrain',
                    'is_active' => true,
                ],

                // =====================================================
                // TRANSACTIONS
                // =====================================================
                [
                    'nom' => 'transactions.supervise',
                    'description' => 'Superviser les transactions',
                    'is_active' => true,
                ],
                [
                    'nom' => 'transactions.view',
                    'description' => 'Consulter les transactions',
                    'is_active' => true,
                ],
                [
                    'nom' => 'transactions.verify',
                    'description' => 'Vérifier une transaction',
                    'is_active' => true,
                ],
                [
                    'nom' => 'transactions.anomalies',
                    'description' => 'Gérer les anomalies des transactions',
                    'is_active' => true,
                ],

                // =====================================================
                // REÇUS
                // =====================================================
                [
                    'nom' => 'recus.view',
                    'description' => 'Consulter les reçus',
                    'is_active' => true,
                ],
                [
                    'nom' => 'recus.verify',
                    'description' => 'Vérifier un reçu',
                    'is_active' => true,
                ],
                [
                    'nom' => 'recus.print',
                    'description' => 'Imprimer un reçu',
                    'is_active' => true,
                ],
                [
                    'nom' => 'recus.download',
                    'description' => 'Télécharger un reçu',
                    'is_active' => true,
                ],

                // =====================================================
                // AGENTS
                // =====================================================
                [
                    'nom' => 'agents.create',
                    'description' => 'Créer un agent collecteur',
                    'is_active' => true,
                ],
                [
                    'nom' => 'agents.view',
                    'description' => 'Consulter les agents',
                    'is_active' => true,
                ],
                [
                    'nom' => 'agents.edit',
                    'description' => 'Modifier un agent',
                    'is_active' => true,
                ],
                [
                    'nom' => 'agents.assign_zone',
                    'description' => 'Affecter un agent à une zone',
                    'is_active' => true,
                ],
                [
                    'nom' => 'agents.deactivate',
                    'description' => 'Désactiver un agent',
                    'is_active' => true,
                ],

                // =====================================================
                // ZONES
                // =====================================================
                [
                    'nom' => 'zones.create',
                    'description' => 'Créer une zone',
                    'is_active' => true,
                ],
                [
                    'nom' => 'zones.view',
                    'description' => 'Consulter les zones',
                    'is_active' => true,
                ],
                [
                    'nom' => 'zones.edit',
                    'description' => 'Modifier une zone',
                    'is_active' => true,
                ],
                [
                    'nom' => 'zones.deactivate',
                    'description' => 'Désactiver une zone',
                    'is_active' => true,
                ],

                // =====================================================
                // FOKONTANY
                // =====================================================
                [
                    'nom' => 'fokontany.create',
                    'description' => 'Créer un fokontany',
                    'is_active' => true,
                ],
                [
                    'nom' => 'fokontany.view',
                    'description' => 'Consulter les fokontany',
                    'is_active' => true,
                ],
                [
                    'nom' => 'fokontany.edit',
                    'description' => 'Modifier un fokontany',
                    'is_active' => true,
                ],
                [
                    'nom' => 'fokontany.deactivate',
                    'description' => 'Désactiver un fokontany',
                    'is_active' => true,
                ],

                // =====================================================
                // MARCHÉS
                // =====================================================
                [
                    'nom' => 'marches.create',
                    'description' => 'Créer un marché',
                    'is_active' => true,
                ],
                [
                    'nom' => 'marches.view',
                    'description' => 'Consulter les marchés',
                    'is_active' => true,
                ],
                [
                    'nom' => 'marches.edit',
                    'description' => 'Modifier un marché',
                    'is_active' => true,
                ],
                [
                    'nom' => 'marches.deactivate',
                    'description' => 'Désactiver un marché',
                    'is_active' => true,
                ],

                // =====================================================
                // EMPLACEMENTS
                // =====================================================
                [
                    'nom' => 'emplacements.create',
                    'description' => 'Créer un emplacement',
                    'is_active' => true,
                ],
                [
                    'nom' => 'emplacements.view',
                    'description' => 'Consulter les emplacements',
                    'is_active' => true,
                ],
                [
                    'nom' => 'emplacements.edit',
                    'description' => 'Modifier un emplacement',
                    'is_active' => true,
                ],
                [
                    'nom' => 'emplacements.deactivate',
                    'description' => 'Désactiver un emplacement',
                    'is_active' => true,
                ],

                // =====================================================
                // CONTRÔLES TERRAIN
                // =====================================================
                [
                    'nom' => 'controles.supervise',
                    'description' => 'Superviser les contrôles',
                    'is_active' => true,
                ],
                [
                    'nom' => 'controles.view',
                    'description' => 'Consulter les contrôles',
                    'is_active' => true,
                ],
                [
                    'nom' => 'controles.register',
                    'description' => 'Enregistrer un contrôle terrain',
                    'is_active' => true,
                ],
                [
                    'nom' => 'controles.analyze',
                    'description' => 'Analyser les contrôles',
                    'is_active' => true,
                ],

                // =====================================================
                // RAPPORTS
                // =====================================================
                [
                    'nom' => 'rapports.generate',
                    'description' => 'Générer un rapport',
                    'is_active' => true,
                ],
                [
                    'nom' => 'rapports.view',
                    'description' => 'Consulter les rapports',
                    'is_active' => true,
                ],
                [
                    'nom' => 'rapports.export',
                    'description' => 'Exporter un rapport',
                    'is_active' => true,
                ],

                // =====================================================
                // AUDIT
                // =====================================================
                [
                    'nom' => 'audit.view',
                    'description' => 'Consulter les journaux d’audit',
                    'is_active' => true,
                ],
                [
                    'nom' => 'audit.actions',
                    'description' => 'Consulter les actions enregistrées',
                    'is_active' => true,
                ],
                [
                    'nom' => 'audit.modifications',
                    'description' => 'Consulter les modifications enregistrées',
                    'is_active' => true,
                ],

                // =====================================================
                // NOTIFICATIONS
                // =====================================================
                [
                    'nom' => 'notifications.view',
                    'description' => 'Consulter les notifications',
                    'is_active' => true,
                ],
                [
                    'nom' => 'notifications.configure',
                    'description' => 'Configurer les notifications',
                    'is_active' => true,
                ],

                // =====================================================
                // PROFIL
                // =====================================================
                [
                    'nom' => 'profile.view',
                    'description' => 'Consulter son profil',
                    'is_active' => true,
                ],
                [
                    'nom' => 'profile.edit',
                    'description' => 'Modifier son profil',
                    'is_active' => true,
                ],

                // =====================================================
                // HORS LIGNE
                // =====================================================
                [
                    'nom' => 'offline.sync',
                    'description' => 'Synchroniser les opérations hors ligne',
                    'is_active' => true,
                ],

                // =====================================================
                // HISTORIQUE
                // =====================================================
                [
                    'nom' => 'history.view',
                    'description' => 'Consulter son historique',
                    'is_active' => true,
                ],

            ],
            ['nom'],
            ['description', 'is_active']
        );
    }
}
