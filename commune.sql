-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Hôte : 127.0.0.1
-- Généré le : jeu. 19 nov. 2026 à 14:59
-- Version du serveur : 10.4.32-MariaDB
-- Version de PHP : 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de données : `commune`
--

-- --------------------------------------------------------

--
-- Structure de la table `affectations`
--

CREATE TABLE `affectations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `taxe_id` bigint(20) UNSIGNED NOT NULL,
  `contribuable_id` bigint(20) UNSIGNED DEFAULT NULL,
  `categorie_contribuable` varchar(255) DEFAULT NULL,
  `zone` varchar(255) DEFAULT NULL,
  `marche` varchar(255) DEFAULT NULL,
  `secteur` varchar(255) DEFAULT NULL,
  `date_debut` date NOT NULL,
  `date_fin` date DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `observations` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `nombre_jours` int(10) UNSIGNED DEFAULT NULL,
  `periodicite_id` bigint(20) UNSIGNED DEFAULT NULL,
  `delai_paiement_jours` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `contribuables_type_id` bigint(20) UNSIGNED DEFAULT NULL,
  `zone_id` bigint(20) UNSIGNED DEFAULT NULL,
  `marche_id` bigint(20) UNSIGNED DEFAULT NULL,
  `fokontany_id` bigint(20) UNSIGNED DEFAULT NULL,
  `surface` decimal(12,2) DEFAULT NULL,
  `nombre_unites` int(10) UNSIGNED DEFAULT NULL,
  `prix_reference` decimal(15,2) DEFAULT NULL,
  `quantite` decimal(15,2) DEFAULT NULL,
  `nombre_nuitees` int(10) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `affectations`
--

INSERT INTO `affectations` (`id`, `taxe_id`, `contribuable_id`, `categorie_contribuable`, `zone`, `marche`, `secteur`, `date_debut`, `date_fin`, `is_active`, `observations`, `created_at`, `updated_at`, `nombre_jours`, `periodicite_id`, `delai_paiement_jours`, `contribuables_type_id`, `zone_id`, `marche_id`, `fokontany_id`, `surface`, `nombre_unites`, `prix_reference`, `quantite`, `nombre_nuitees`) VALUES
(6, 8, 7, NULL, NULL, NULL, NULL, '2026-11-16', NULL, 1, NULL, '2026-11-16 08:59:55', '2026-11-16 08:59:55', 12, 1, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(8, 9, 8, NULL, NULL, NULL, NULL, '2026-11-16', '2027-11-20', 1, NULL, '2026-11-16 09:17:03', '2026-11-16 09:17:03', 220, 1, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(9, 8, 9, NULL, NULL, NULL, NULL, '2026-11-16', '2026-11-19', 1, NULL, '2026-11-16 15:44:45', '2026-11-16 15:44:45', 3, 1, 1, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(10, 7, 9, NULL, NULL, NULL, NULL, '2026-11-16', '2027-01-19', 1, NULL, '2026-11-16 18:08:18', '2026-11-16 18:08:18', 12, 6, 10, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL),
(13, 10, 7, NULL, NULL, NULL, NULL, '2026-11-17', '2026-12-12', 1, NULL, '2026-11-16 18:47:20', '2026-11-16 18:47:20', NULL, 3, 0, NULL, NULL, NULL, NULL, 250.00, NULL, NULL, NULL, NULL),
(15, 11, 7, NULL, NULL, NULL, NULL, '2026-11-16', NULL, 1, NULL, '2026-11-16 18:55:15', '2026-11-16 18:55:15', NULL, 3, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 20),
(17, 11, 8, NULL, NULL, NULL, NULL, '2026-10-17', '2026-11-17', 1, NULL, '2026-11-16 19:38:16', '2026-11-16 19:38:16', NULL, 3, 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 123);

-- --------------------------------------------------------

--
-- Structure de la table `agents`
--

CREATE TABLE `agents` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `agents`
--

INSERT INTO `agents` (`id`, `user_id`, `created_at`, `updated_at`) VALUES
(1, 5, '2026-11-14 05:11:46', '2026-11-14 05:11:46'),
(2, 10, '2026-11-16 13:12:27', '2026-11-16 13:12:27');

-- --------------------------------------------------------

--
-- Structure de la table `agent_zones`
--

CREATE TABLE `agent_zones` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `agent_id` bigint(20) UNSIGNED NOT NULL,
  `zone_id` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `agent_zones`
--

INSERT INTO `agent_zones` (`id`, `agent_id`, `zone_id`, `created_at`, `updated_at`) VALUES
(2, 1, 1, '2026-11-14 08:16:44', '2026-11-14 08:16:44');

-- --------------------------------------------------------

--
-- Structure de la table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `actor_id` bigint(20) UNSIGNED DEFAULT NULL,
  `action` varchar(100) NOT NULL,
  `subject_type` varchar(150) DEFAULT NULL,
  `subject_id` bigint(20) UNSIGNED DEFAULT NULL,
  `description` text DEFAULT NULL,
  `old_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`old_values`)),
  `new_values` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`new_values`)),
  `ip_address` varchar(45) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `audit_logs`
--

INSERT INTO `audit_logs` (`id`, `actor_id`, `action`, `subject_type`, `subject_id`, `description`, `old_values`, `new_values`, `ip_address`, `created_at`, `updated_at`) VALUES
(1, 2, 'taxe.created', 'App\\Models\\Taxe', 1, 'Modification de la taxe Taxe foncier.', '[]', '{\"code\":\"TAXE-FONCIER\",\"libelle\":\"Taxe foncier\",\"nature\":\"taxe\",\"type_montant\":\"fixe\",\"montant_fixe\":\"1000.00\",\"regle_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"periodicite_id\":null,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-13 06:12:07', '2026-11-13 06:12:07'),
(2, 2, 'taxe.created', 'App\\Models\\Taxe', 2, 'Modification de la taxe Droit de place au marché.', '[]', '{\"code\":\"TAXE-MARCHE\",\"libelle\":\"Droit de place au march\\u00e9\",\"nature\":\"redevance\",\"type_montant\":\"fixe\",\"montant_fixe\":\"500.00\",\"regle_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"periodicite_id\":null,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-13 06:32:36', '2026-11-13 06:32:36'),
(3, 2, 'taxe.created', 'App\\Models\\Taxe', 3, 'Modification de la taxe fjnd.', '[]', '{\"code\":\"dfgnj\",\"libelle\":\"fjnd\",\"nature\":\"redevance\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"surface * tarif_unitaire\",\"base_calcul\":\"surface\",\"parametres_calcul\":[\"surface\"],\"tarif_unitaire\":\"200.00\",\"periodicite_id\":null,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-14 04:40:48', '2026-11-14 04:40:48'),
(4, 2, 'agent.zones_synced', 'App\\Models\\Agent', 1, 'Modification des zones affectées à un agent.', '{\"zone_ids\":[]}', '{\"zone_ids\":[1]}', '127.0.0.1', '2026-11-14 05:38:38', '2026-11-14 05:38:38'),
(5, 2, 'agent.zones_synced', 'App\\Models\\Agent', 1, 'Modification des zones affectées à un agent.', '{\"zone_ids\":[1]}', '{\"zone_ids\":[]}', '127.0.0.1', '2026-11-14 06:53:05', '2026-11-14 06:53:05'),
(6, 2, 'agent.zones_synced', 'App\\Models\\Agent', 1, 'Modification des zones affectées à un agent.', '{\"zone_ids\":[]}', '{\"zone_ids\":[1]}', '127.0.0.1', '2026-11-14 08:16:44', '2026-11-14 08:16:44'),
(7, 5, 'profile.updated', 'App\\Models\\User', 5, 'Modification du profil personnel.', '{\"nom\":\"rakoto\",\"prenom\":\"jean\",\"email\":\"jean@commune.mg\"}', '{\"nom\":\"RAKOTO\",\"prenom\":\"jean\",\"email\":\"jean@commune.mg\"}', '127.0.0.1', '2026-11-14 09:47:37', '2026-11-14 09:47:37'),
(8, 2, 'taxe.updated', 'App\\Models\\Taxe', 2, 'Modification de la taxe Droit de place au marché.', '{\"libelle\":\"Droit de place au march\\u00e9\",\"description\":\"Redevance per\\u00e7ue aupr\\u00e8s des commer\\u00e7ants pour l\'occupation d\'une place au march\\u00e9 communal.\",\"nature\":\"redevance\",\"periodicite_id\":null,\"n\":null,\"partiel\":false,\"is_active\":true,\"montant_fixe\":\"500.00\",\"type_montant\":\"fixe\",\"delai_paiement_jours\":0,\"parametres_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"regle_calcul\":null}', '{\"libelle\":\"Droit de place au march\\u00e9\",\"description\":\"Redevance per\\u00e7ue aupr\\u00e8s des commer\\u00e7ants pour l\'occupation d\'une place au march\\u00e9 communal.\",\"nature\":\"redevance\",\"periodicite_id\":3,\"n\":null,\"partiel\":false,\"is_active\":true,\"montant_fixe\":\"500.00\",\"type_montant\":\"fixe\",\"delai_paiement_jours\":0,\"parametres_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"regle_calcul\":null}', '127.0.0.1', '2026-11-15 03:57:20', '2026-11-15 03:57:20'),
(9, 2, 'taxe.created', 'App\\Models\\Taxe', 4, 'Modification de la taxe sdsdd.', '[]', '{\"code\":\"CLT-TAX-001\",\"libelle\":\"sdsdd\",\"nature\":\"redevance\",\"type_montant\":\"fixe\",\"montant_fixe\":\"1000.00\",\"regle_calcul\":null,\"base_calcul\":null,\"parametres_calcul\":null,\"tarif_unitaire\":null,\"periodicite_id\":3,\"n\":null,\"delai_paiement_jours\":2,\"partiel\":false,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 04:02:56', '2026-11-15 04:02:56'),
(10, 2, 'taxe.updated', 'App\\Models\\Taxe', 1, 'Modification de la taxe Impôt foncier sur les propriétés bâties (IFPB).', '{\"libelle\":\"sdsdd\",\"description\":\"s\",\"nature\":\"redevance\",\"periodicite_id\":3,\"n\":null,\"partiel\":false,\"is_active\":true,\"montant_fixe\":\"1000.00\",\"type_montant\":\"fixe\",\"delai_paiement_jours\":2,\"parametres_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"regle_calcul\":null}', '{\"libelle\":\"Imp\\u00f4t foncier sur les propri\\u00e9t\\u00e9s b\\u00e2ties (IFPB)\",\"description\":\"Imposition des maisons, b\\u00e2timents commerciaux et autres constructions imposables.\",\"nature\":\"taxe\",\"periodicite_id\":6,\"n\":null,\"partiel\":false,\"is_active\":true,\"montant_fixe\":\"200.00\",\"type_montant\":\"fixe\",\"delai_paiement_jours\":30,\"parametres_calcul\":null,\"base_calcul\":null,\"tarif_unitaire\":null,\"regle_calcul\":null}', '127.0.0.1', '2026-11-15 04:16:35', '2026-11-15 04:16:35'),
(11, 2, 'taxe.updated', 'App\\Models\\Taxe', 1, 'Modification de la taxe Impôt foncier sur les propriétés bâties (IFPB).', '{\"libelle\":\"Imp\\u00f4t foncier sur les propri\\u00e9t\\u00e9s b\\u00e2ties (IFPB)\",\"description\":\"Imposition des maisons, b\\u00e2timents commerciaux et autres constructions imposables.\",\"nature\":\"taxe\",\"type_montant\":\"fixe\",\"tarif_unitaire\":null,\"periodicite_id\":6,\"n\":null,\"partiel\":false,\"is_active\":true,\"parametres_calcul\":null,\"delai_paiement_jours\":30,\"base_calcul\":null,\"regle_calcul\":null,\"montant_fixe\":\"200.00\",\"tranches\":null}', '{\"libelle\":\"Imp\\u00f4t foncier sur les propri\\u00e9t\\u00e9s b\\u00e2ties (IFPB)\",\"description\":\"Imposition des maisons, b\\u00e2timents commerciaux et autres constructions imposables.\",\"nature\":\"taxe\",\"type_montant\":\"regle\",\"tarif_unitaire\":\"10.00\",\"periodicite_id\":6,\"n\":null,\"partiel\":false,\"is_active\":true,\"parametres_calcul\":[\"pourcentage\"],\"delai_paiement_jours\":30,\"base_calcul\":null,\"regle_calcul\":\"prix_reference * tarif_unitaire \\/ 100\",\"montant_fixe\":null,\"tranches\":null}', '127.0.0.1', '2026-11-15 04:46:54', '2026-11-15 04:46:54'),
(12, 2, 'taxe.created', 'App\\Models\\Taxe', 5, 'Modification de la taxe Impôt foncier sur les terrains (IFT).', '[]', '{\"code\":\"CLT-TAX-002\",\"libelle\":\"Imp\\u00f4t foncier sur les terrains (IFT)\",\"nature\":\"taxe\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"tarif_par_tranche\",\"base_calcul\":\"surface\",\"parametres_calcul\":[\"tranche\"],\"tranches\":[{\"minimum\":500,\"maximum\":null,\"montant\":1000}],\"tarif_unitaire\":null,\"periodicite_id\":6,\"n\":null,\"delai_paiement_jours\":30,\"partiel\":true,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 05:47:15', '2026-11-15 05:47:15'),
(13, 2, 'taxe.created', 'App\\Models\\Taxe', 6, 'Modification de la taxe Taxe sur les activités commerciales.', '[]', '{\"code\":\"CLT-TAX-003\",\"libelle\":\"Taxe sur les activit\\u00e9s commerciales\",\"nature\":\"taxe\",\"type_montant\":\"fixe\",\"montant_fixe\":\"1000.00\",\"regle_calcul\":null,\"base_calcul\":null,\"parametres_calcul\":null,\"tranches\":null,\"tarif_unitaire\":null,\"periodicite_id\":6,\"n\":null,\"delai_paiement_jours\":30,\"partiel\":false,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 06:41:15', '2026-11-15 06:41:15'),
(14, 2, 'taxe.created', 'App\\Models\\Taxe', 7, 'Modification de la taxe Taxe d’emplacement au marché.', '[]', '{\"code\":\"CLT-TAX-004\",\"libelle\":\"Taxe d\\u2019emplacement au march\\u00e9\",\"nature\":\"redevance\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"nombre_jours * tarif_unitaire\",\"base_calcul\":\"nombre_jours\",\"parametres_calcul\":[\"nombre_jours\"],\"tranches\":null,\"tarif_unitaire\":\"1000.00\",\"periodicite_id\":6,\"n\":null,\"delai_paiement_jours\":10,\"partiel\":true,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 06:49:19', '2026-11-15 06:49:19'),
(15, 2, 'taxe.created', 'App\\Models\\Taxe', 8, 'Modification de la taxe Droit de vente au marché.', '[]', '{\"code\":\"CLT-TAX-005\",\"libelle\":\"Droit de vente au march\\u00e9\",\"nature\":\"taxe\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"nombre_jours * tarif_unitaire\",\"base_calcul\":\"nombre_jours\",\"parametres_calcul\":[\"nombre_jours\"],\"tranches\":null,\"tarif_unitaire\":\"500.00\",\"periodicite_id\":1,\"n\":null,\"delai_paiement_jours\":1,\"partiel\":false,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 06:51:17', '2026-11-15 06:51:17'),
(16, 2, 'taxe.created', 'App\\Models\\Taxe', 9, 'Modification de la taxe Redevance de stationnements.', '[]', '{\"code\":\"CLT-TAX-006\",\"libelle\":\"Redevance de stationnements\",\"nature\":\"redevance\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"nombre_jours * tarif_unitaire\",\"base_calcul\":\"nombre_jours\",\"parametres_calcul\":[\"nombre_jours\"],\"tranches\":null,\"tarif_unitaire\":\"200.00\",\"periodicite_id\":1,\"n\":null,\"delai_paiement_jours\":1,\"partiel\":false,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 06:52:56', '2026-11-15 06:52:56'),
(17, 2, 'taxe.created', 'App\\Models\\Taxe', 10, 'Modification de la taxe Redevance d\'occupation de domaine public.', '[]', '{\"code\":\"CLT-TAX-007\",\"libelle\":\"Redevance d\'occupation de domaine public\",\"nature\":\"redevance\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"surface * tarif_unitaire\",\"base_calcul\":\"surface\",\"parametres_calcul\":[\"surface\"],\"tranches\":null,\"tarif_unitaire\":\"10000.00\",\"periodicite_id\":3,\"n\":null,\"delai_paiement_jours\":0,\"partiel\":true,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-15 06:54:40', '2026-11-15 06:54:40'),
(18, 5, 'controle.created', 'App\\Models\\Controle', 1, 'Enregistrement d’un contrôle terrain.', NULL, '{\"statut\":\"conforme\",\"contribuable_id\":9}', '192.168.43.1', '2026-11-16 18:14:24', '2026-11-16 18:14:24'),
(19, 5, 'controle.created', 'App\\Models\\Controle', 2, 'Enregistrement d’un contrôle terrain.', NULL, '{\"statut\":\"non_identifie\",\"contribuable_id\":7}', '192.168.43.1', '2026-11-16 18:33:23', '2026-11-16 18:33:23'),
(20, 2, 'taxe.created', 'App\\Models\\Taxe', 11, 'Modification de la taxe jirama.', '[]', '{\"code\":\"CTL-TAX-008\",\"libelle\":\"jirama\",\"nature\":\"redevance\",\"type_montant\":\"regle\",\"montant_fixe\":null,\"regle_calcul\":\"nombre_nuitees * tarif_unitaire\",\"base_calcul\":\"nombre_nuitees\",\"parametres_calcul\":[\"nombre_nuitees\"],\"tranches\":null,\"tarif_unitaire\":\"150.00\",\"periodicite_id\":3,\"n\":null,\"delai_paiement_jours\":0,\"partiel\":true,\"contribuables_type_id\":null,\"zone_id\":null,\"marche_id\":null,\"fokontany_id\":null,\"is_active\":true}', '127.0.0.1', '2026-11-16 18:50:02', '2026-11-16 18:50:02'),
(21, 5, 'controle.created', 'App\\Models\\Controle', 3, 'Enregistrement d’un contrôle terrain.', NULL, '{\"statut\":\"conforme\",\"contribuable_id\":7}', '192.168.43.1', '2026-11-16 19:35:19', '2026-11-16 19:35:19');

-- --------------------------------------------------------

--
-- Structure de la table `cache`
--

CREATE TABLE `cache` (
  `key` varchar(255) NOT NULL,
  `value` mediumtext NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `cache`
--

INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('admin@gmail.com|127.0.0.1', 'i:1;', 1794726328),
('admin@gmail.com|127.0.0.1:timer', 'i:1794726328;', 1794726328),
('admin01@commune.mg|127.0.0.1', 'i:1;', 1794637309),
('admin01@commune.mg|127.0.0.1:timer', 'i:1794637309;', 1794637309),
('jean-ag@commune.mg|127.0.0.1', 'i:1;', 1794644793),
('jean-ag@commune.mg|127.0.0.1:timer', 'i:1794644793;', 1794644793);
INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('roster:project:v3:591cfa8bd630b1043f36c2ed0276f92d', 'O:26:\"Laravel\\Roster\\ProjectScan\":8:{s:8:\"basePath\";s:33:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\\";s:3:\"php\";O:35:\"Laravel\\Roster\\Ecosystems\\Ecosystem\":2:{s:9:\"\0*\0byName\";a:139:{s:23:\"barryvdh/laravel-dompdf\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"barryvdh/laravel-dompdf\";s:10:\"\0*\0version\";s:5:\"3.1.2\";s:9:\"\0*\0source\";E:43:\"Laravel\\Roster\\Enums\\PackageSource:Composer\";s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^3.1\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\barryvdh\\laravel-dompdf\";}s:10:\"brick/math\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:10:\"brick/math\";s:10:\"\0*\0version\";s:6:\"0.14.8\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:50:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\brick\\math\";}s:31:\"carbonphp/carbon-doctrine-types\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:31:\"carbonphp/carbon-doctrine-types\";s:10:\"\0*\0version\";s:5:\"3.2.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:71:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\carbonphp\\carbon-doctrine-types\";}s:23:\"dflydev/dot-access-data\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"dflydev/dot-access-data\";s:10:\"\0*\0version\";s:5:\"3.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\dflydev\\dot-access-data\";}s:18:\"doctrine/inflector\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:18:\"doctrine/inflector\";s:10:\"\0*\0version\";s:5:\"2.1.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:58:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\doctrine\\inflector\";}s:14:\"doctrine/lexer\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"doctrine/lexer\";s:10:\"\0*\0version\";s:5:\"3.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\doctrine\\lexer\";}s:13:\"dompdf/dompdf\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"dompdf/dompdf\";s:10:\"\0*\0version\";s:5:\"3.1.6\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\dompdf\\dompdf\";}s:19:\"dompdf/php-font-lib\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"dompdf/php-font-lib\";s:10:\"\0*\0version\";s:5:\"1.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\dompdf\\php-font-lib\";}s:18:\"dompdf/php-svg-lib\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:18:\"dompdf/php-svg-lib\";s:10:\"\0*\0version\";s:5:\"1.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:58:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\dompdf\\php-svg-lib\";}s:29:\"dragonmantank/cron-expression\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:29:\"dragonmantank/cron-expression\";s:10:\"\0*\0version\";s:5:\"3.6.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:69:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\dragonmantank\\cron-expression\";}s:23:\"egulias/email-validator\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"egulias/email-validator\";s:10:\"\0*\0version\";s:5:\"4.0.4\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\egulias\\email-validator\";}s:18:\"fruitcake/php-cors\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:18:\"fruitcake/php-cors\";s:10:\"\0*\0version\";s:5:\"1.4.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:58:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\fruitcake\\php-cors\";}s:27:\"graham-campbell/result-type\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:27:\"graham-campbell/result-type\";s:10:\"\0*\0version\";s:5:\"1.2.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:67:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\graham-campbell\\result-type\";}s:17:\"guzzlehttp/guzzle\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"guzzlehttp/guzzle\";s:10:\"\0*\0version\";s:6:\"7.15.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\guzzlehttp\\guzzle\";}s:19:\"guzzlehttp/promises\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"guzzlehttp/promises\";s:10:\"\0*\0version\";s:5:\"2.5.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\guzzlehttp\\promises\";}s:15:\"guzzlehttp/psr7\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"guzzlehttp/psr7\";s:10:\"\0*\0version\";s:6:\"2.13.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\guzzlehttp\\psr7\";}s:23:\"guzzlehttp/uri-template\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"guzzlehttp/uri-template\";s:10:\"\0*\0version\";s:6:\"1.0.11\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\guzzlehttp\\uri-template\";}s:25:\"inertiajs/inertia-laravel\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"inertiajs/inertia-laravel\";s:10:\"\0*\0version\";s:6:\"2.0.28\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^2.0\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\inertiajs\\inertia-laravel\";}s:17:\"laravel/framework\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"laravel/framework\";s:10:\"\0*\0version\";s:7:\"12.69.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:5:\"^12.0\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\framework\";}s:15:\"laravel/prompts\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"laravel/prompts\";s:10:\"\0*\0version\";s:6:\"0.3.24\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\prompts\";}s:15:\"laravel/sanctum\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"laravel/sanctum\";s:10:\"\0*\0version\";s:5:\"4.3.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^4.0\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\sanctum\";}s:28:\"laravel/serializable-closure\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:28:\"laravel/serializable-closure\";s:10:\"\0*\0version\";s:5:\"2.1.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:68:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\serializable-closure\";}s:14:\"laravel/tinker\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"laravel/tinker\";s:10:\"\0*\0version\";s:6:\"2.11.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:7:\"^2.10.1\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\tinker\";}s:17:\"league/commonmark\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"league/commonmark\";s:10:\"\0*\0version\";s:6:\"2.10.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\commonmark\";}s:13:\"league/config\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"league/config\";s:10:\"\0*\0version\";s:5:\"1.2.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\config\";}s:16:\"league/flysystem\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"league/flysystem\";s:10:\"\0*\0version\";s:6:\"3.36.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\flysystem\";}s:22:\"league/flysystem-local\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"league/flysystem-local\";s:10:\"\0*\0version\";s:6:\"3.35.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\flysystem-local\";}s:26:\"league/mime-type-detection\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:26:\"league/mime-type-detection\";s:10:\"\0*\0version\";s:6:\"1.17.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:66:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\mime-type-detection\";}s:10:\"league/uri\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:10:\"league/uri\";s:10:\"\0*\0version\";s:5:\"7.8.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:50:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\uri\";}s:21:\"league/uri-interfaces\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"league/uri-interfaces\";s:10:\"\0*\0version\";s:5:\"7.8.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\league\\uri-interfaces\";}s:17:\"masterminds/html5\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"masterminds/html5\";s:10:\"\0*\0version\";s:6:\"2.12.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\masterminds\\html5\";}s:15:\"monolog/monolog\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"monolog/monolog\";s:10:\"\0*\0version\";s:6:\"3.12.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\monolog\\monolog\";}s:13:\"nesbot/carbon\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"nesbot/carbon\";s:10:\"\0*\0version\";s:6:\"3.14.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nesbot\\carbon\";}s:12:\"nette/schema\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"nette/schema\";s:10:\"\0*\0version\";s:5:\"1.3.6\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nette\\schema\";}s:11:\"nette/utils\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:11:\"nette/utils\";s:10:\"\0*\0version\";s:5:\"4.1.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:51:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nette\\utils\";}s:16:\"nikic/php-parser\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"nikic/php-parser\";s:10:\"\0*\0version\";s:5:\"5.9.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nikic\\php-parser\";}s:19:\"nunomaduro/termwind\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"nunomaduro/termwind\";s:10:\"\0*\0version\";s:5:\"2.4.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nunomaduro\\termwind\";}s:19:\"phpoption/phpoption\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"phpoption/phpoption\";s:10:\"\0*\0version\";s:6:\"1.10.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpoption\\phpoption\";}s:9:\"psr/clock\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:9:\"psr/clock\";s:10:\"\0*\0version\";s:5:\"1.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:49:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\clock\";}s:13:\"psr/container\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"psr/container\";s:10:\"\0*\0version\";s:5:\"2.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\container\";}s:20:\"psr/event-dispatcher\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"psr/event-dispatcher\";s:10:\"\0*\0version\";s:5:\"1.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\event-dispatcher\";}s:15:\"psr/http-client\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"psr/http-client\";s:10:\"\0*\0version\";s:5:\"1.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\http-client\";}s:16:\"psr/http-factory\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"psr/http-factory\";s:10:\"\0*\0version\";s:5:\"1.1.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\http-factory\";}s:16:\"psr/http-message\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"psr/http-message\";s:10:\"\0*\0version\";s:3:\"2.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\http-message\";}s:7:\"psr/log\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:7:\"psr/log\";s:10:\"\0*\0version\";s:5:\"3.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:47:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\log\";}s:16:\"psr/simple-cache\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"psr/simple-cache\";s:10:\"\0*\0version\";s:5:\"3.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psr\\simple-cache\";}s:9:\"psy/psysh\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:9:\"psy/psysh\";s:10:\"\0*\0version\";s:7:\"0.12.24\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:49:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\psy\\psysh\";}s:23:\"ralouphie/getallheaders\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"ralouphie/getallheaders\";s:10:\"\0*\0version\";s:5:\"3.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\ralouphie\\getallheaders\";}s:17:\"ramsey/collection\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"ramsey/collection\";s:10:\"\0*\0version\";s:5:\"2.1.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\ramsey\\collection\";}s:11:\"ramsey/uuid\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:11:\"ramsey/uuid\";s:10:\"\0*\0version\";s:5:\"4.9.4\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:51:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\ramsey\\uuid\";}s:25:\"sabberworm/php-css-parser\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"sabberworm/php-css-parser\";s:10:\"\0*\0version\";s:5:\"9.5.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sabberworm\\php-css-parser\";}s:13:\"symfony/clock\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"symfony/clock\";s:10:\"\0*\0version\";s:5:\"7.4.8\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\clock\";}s:15:\"symfony/console\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"symfony/console\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\console\";}s:20:\"symfony/css-selector\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"symfony/css-selector\";s:10:\"\0*\0version\";s:6:\"7.4.18\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\css-selector\";}s:29:\"symfony/deprecation-contracts\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:29:\"symfony/deprecation-contracts\";s:10:\"\0*\0version\";s:5:\"3.7.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:69:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\deprecation-contracts\";}s:21:\"symfony/error-handler\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"symfony/error-handler\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\error-handler\";}s:24:\"symfony/event-dispatcher\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:24:\"symfony/event-dispatcher\";s:10:\"\0*\0version\";s:6:\"7.4.17\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:64:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\event-dispatcher\";}s:34:\"symfony/event-dispatcher-contracts\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:34:\"symfony/event-dispatcher-contracts\";s:10:\"\0*\0version\";s:5:\"3.7.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:74:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\event-dispatcher-contracts\";}s:14:\"symfony/finder\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"symfony/finder\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\finder\";}s:23:\"symfony/http-foundation\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"symfony/http-foundation\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\http-foundation\";}s:19:\"symfony/http-kernel\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"symfony/http-kernel\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\http-kernel\";}s:14:\"symfony/mailer\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"symfony/mailer\";s:10:\"\0*\0version\";s:6:\"7.4.19\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\mailer\";}s:12:\"symfony/mime\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"symfony/mime\";s:10:\"\0*\0version\";s:6:\"7.4.19\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\mime\";}s:22:\"symfony/polyfill-ctype\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"symfony/polyfill-ctype\";s:10:\"\0*\0version\";s:6:\"1.37.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-ctype\";}s:30:\"symfony/polyfill-intl-grapheme\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:30:\"symfony/polyfill-intl-grapheme\";s:10:\"\0*\0version\";s:6:\"1.41.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:70:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-intl-grapheme\";}s:25:\"symfony/polyfill-intl-idn\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"symfony/polyfill-intl-idn\";s:10:\"\0*\0version\";s:6:\"1.42.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-intl-idn\";}s:32:\"symfony/polyfill-intl-normalizer\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:32:\"symfony/polyfill-intl-normalizer\";s:10:\"\0*\0version\";s:6:\"1.42.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:72:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-intl-normalizer\";}s:25:\"symfony/polyfill-mbstring\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"symfony/polyfill-mbstring\";s:10:\"\0*\0version\";s:6:\"1.38.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-mbstring\";}s:22:\"symfony/polyfill-php80\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"symfony/polyfill-php80\";s:10:\"\0*\0version\";s:6:\"1.37.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-php80\";}s:22:\"symfony/polyfill-php83\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"symfony/polyfill-php83\";s:10:\"\0*\0version\";s:6:\"1.41.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-php83\";}s:22:\"symfony/polyfill-php84\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"symfony/polyfill-php84\";s:10:\"\0*\0version\";s:6:\"1.38.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-php84\";}s:22:\"symfony/polyfill-php85\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"symfony/polyfill-php85\";s:10:\"\0*\0version\";s:6:\"1.41.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-php85\";}s:21:\"symfony/polyfill-uuid\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"symfony/polyfill-uuid\";s:10:\"\0*\0version\";s:6:\"1.37.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\polyfill-uuid\";}s:15:\"symfony/process\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"symfony/process\";s:10:\"\0*\0version\";s:6:\"7.4.19\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\process\";}s:15:\"symfony/routing\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"symfony/routing\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\routing\";}s:25:\"symfony/service-contracts\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"symfony/service-contracts\";s:10:\"\0*\0version\";s:5:\"3.7.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\service-contracts\";}s:14:\"symfony/string\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"symfony/string\";s:10:\"\0*\0version\";s:6:\"7.4.19\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\string\";}s:19:\"symfony/translation\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"symfony/translation\";s:10:\"\0*\0version\";s:6:\"7.4.17\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\translation\";}s:29:\"symfony/translation-contracts\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:29:\"symfony/translation-contracts\";s:10:\"\0*\0version\";s:5:\"3.7.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:69:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\translation-contracts\";}s:11:\"symfony/uid\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:11:\"symfony/uid\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:51:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\uid\";}s:18:\"symfony/var-dumper\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:18:\"symfony/var-dumper\";s:10:\"\0*\0version\";s:6:\"7.4.18\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:58:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\var-dumper\";}s:15:\"tightenco/ziggy\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"tightenco/ziggy\";s:10:\"\0*\0version\";s:5:\"2.6.4\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^2.4\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\tightenco\\ziggy\";}s:33:\"tijsverkoyen/css-to-inline-styles\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:33:\"tijsverkoyen/css-to-inline-styles\";s:10:\"\0*\0version\";s:5:\"2.4.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:73:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\tijsverkoyen\\css-to-inline-styles\";}s:16:\"vlucas/phpdotenv\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"vlucas/phpdotenv\";s:10:\"\0*\0version\";s:5:\"5.7.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\vlucas\\phpdotenv\";}s:19:\"voku/portable-ascii\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"voku/portable-ascii\";s:10:\"\0*\0version\";s:5:\"2.1.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:0;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\voku\\portable-ascii\";}s:17:\"brianium/paratest\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"brianium/paratest\";s:10:\"\0*\0version\";s:5:\"7.8.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\brianium\\paratest\";}s:15:\"composer/semver\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"composer/semver\";s:10:\"\0*\0version\";s:5:\"3.5.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\composer\\semver\";}s:21:\"doctrine/deprecations\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"doctrine/deprecations\";s:10:\"\0*\0version\";s:5:\"1.1.6\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\doctrine\\deprecations\";}s:14:\"fakerphp/faker\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"fakerphp/faker\";s:10:\"\0*\0version\";s:6:\"1.24.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:5:\"^1.23\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\fakerphp\\faker\";}s:22:\"fidry/cpu-core-counter\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"fidry/cpu-core-counter\";s:10:\"\0*\0version\";s:5:\"1.4.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\fidry\\cpu-core-counter\";}s:11:\"filp/whoops\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:11:\"filp/whoops\";s:10:\"\0*\0version\";s:6:\"2.18.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:51:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\filp\\whoops\";}s:21:\"hamcrest/hamcrest-php\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"hamcrest/hamcrest-php\";s:10:\"\0*\0version\";s:5:\"3.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\hamcrest\\hamcrest-php\";}s:30:\"jean85/pretty-package-versions\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:30:\"jean85/pretty-package-versions\";s:10:\"\0*\0version\";s:5:\"2.1.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:70:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\jean85\\pretty-package-versions\";}s:13:\"laravel/boost\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:13:\"laravel/boost\";s:10:\"\0*\0version\";s:6:\"2.10.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^2.2\";s:7:\"\0*\0path\";s:53:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\boost\";}s:11:\"laravel/mcp\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:11:\"laravel/mcp\";s:10:\"\0*\0version\";s:5:\"1.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:51:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\mcp\";}s:12:\"laravel/pail\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"laravel/pail\";s:10:\"\0*\0version\";s:5:\"1.2.7\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:6:\"^1.2.2\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\pail\";}s:12:\"laravel/pint\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"laravel/pint\";s:10:\"\0*\0version\";s:6:\"1.30.4\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:5:\"^1.18\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\pint\";}s:14:\"laravel/roster\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"laravel/roster\";s:10:\"\0*\0version\";s:5:\"1.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\roster\";}s:12:\"laravel/sail\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"laravel/sail\";s:10:\"\0*\0version\";s:6:\"1.68.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:5:\"^1.41\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\laravel\\sail\";}s:15:\"mockery/mockery\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"mockery/mockery\";s:10:\"\0*\0version\";s:6:\"1.6.15\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^1.6\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\mockery\\mockery\";}s:17:\"myclabs/deep-copy\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"myclabs/deep-copy\";s:10:\"\0*\0version\";s:6:\"1.14.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\myclabs\\deep-copy\";}s:20:\"nunomaduro/collision\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"nunomaduro/collision\";s:10:\"\0*\0version\";s:5:\"8.9.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^8.6\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\nunomaduro\\collision\";}s:12:\"pestphp/pest\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"pestphp/pest\";s:10:\"\0*\0version\";s:5:\"3.8.7\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^3.8\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\pestphp\\pest\";}s:19:\"pestphp/pest-plugin\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"pestphp/pest-plugin\";s:10:\"\0*\0version\";s:5:\"3.0.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\pestphp\\pest-plugin\";}s:24:\"pestphp/pest-plugin-arch\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:24:\"pestphp/pest-plugin-arch\";s:10:\"\0*\0version\";s:5:\"3.1.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:64:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\pestphp\\pest-plugin-arch\";}s:27:\"pestphp/pest-plugin-laravel\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:27:\"pestphp/pest-plugin-laravel\";s:10:\"\0*\0version\";s:5:\"3.2.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:1;s:13:\"\0*\0constraint\";s:4:\"^3.2\";s:7:\"\0*\0path\";s:67:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\pestphp\\pest-plugin-laravel\";}s:26:\"pestphp/pest-plugin-mutate\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:26:\"pestphp/pest-plugin-mutate\";s:10:\"\0*\0version\";s:5:\"3.0.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:66:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\pestphp\\pest-plugin-mutate\";}s:16:\"phar-io/manifest\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"phar-io/manifest\";s:10:\"\0*\0version\";s:5:\"2.0.4\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phar-io\\manifest\";}s:15:\"phar-io/version\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"phar-io/version\";s:10:\"\0*\0version\";s:5:\"3.2.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phar-io\\version\";}s:31:\"phpdocumentor/reflection-common\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:31:\"phpdocumentor/reflection-common\";s:10:\"\0*\0version\";s:5:\"2.2.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:71:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpdocumentor\\reflection-common\";}s:33:\"phpdocumentor/reflection-docblock\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:33:\"phpdocumentor/reflection-docblock\";s:10:\"\0*\0version\";s:5:\"6.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:73:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpdocumentor\\reflection-docblock\";}s:27:\"phpdocumentor/type-resolver\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:27:\"phpdocumentor/type-resolver\";s:10:\"\0*\0version\";s:5:\"2.1.0\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:67:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpdocumentor\\type-resolver\";}s:21:\"phpstan/phpdoc-parser\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"phpstan/phpdoc-parser\";s:10:\"\0*\0version\";s:5:\"2.3.6\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpstan\\phpdoc-parser\";}s:25:\"phpunit/php-code-coverage\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"phpunit/php-code-coverage\";s:10:\"\0*\0version\";s:7:\"11.0.12\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\php-code-coverage\";}s:25:\"phpunit/php-file-iterator\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"phpunit/php-file-iterator\";s:10:\"\0*\0version\";s:5:\"5.1.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\php-file-iterator\";}s:19:\"phpunit/php-invoker\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"phpunit/php-invoker\";s:10:\"\0*\0version\";s:5:\"5.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\php-invoker\";}s:25:\"phpunit/php-text-template\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:25:\"phpunit/php-text-template\";s:10:\"\0*\0version\";s:5:\"4.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:65:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\php-text-template\";}s:17:\"phpunit/php-timer\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"phpunit/php-timer\";s:10:\"\0*\0version\";s:5:\"7.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\php-timer\";}s:15:\"phpunit/phpunit\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:15:\"phpunit/phpunit\";s:10:\"\0*\0version\";s:7:\"11.5.56\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:55:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\phpunit\\phpunit\";}s:20:\"sebastian/cli-parser\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"sebastian/cli-parser\";s:10:\"\0*\0version\";s:5:\"3.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\cli-parser\";}s:19:\"sebastian/code-unit\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:19:\"sebastian/code-unit\";s:10:\"\0*\0version\";s:5:\"3.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:59:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\code-unit\";}s:34:\"sebastian/code-unit-reverse-lookup\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:34:\"sebastian/code-unit-reverse-lookup\";s:10:\"\0*\0version\";s:5:\"4.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:74:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\code-unit-reverse-lookup\";}s:20:\"sebastian/comparator\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"sebastian/comparator\";s:10:\"\0*\0version\";s:5:\"6.3.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\comparator\";}s:20:\"sebastian/complexity\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:20:\"sebastian/complexity\";s:10:\"\0*\0version\";s:5:\"4.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:60:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\complexity\";}s:14:\"sebastian/diff\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"sebastian/diff\";s:10:\"\0*\0version\";s:5:\"6.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\diff\";}s:21:\"sebastian/environment\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:21:\"sebastian/environment\";s:10:\"\0*\0version\";s:5:\"7.2.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:61:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\environment\";}s:18:\"sebastian/exporter\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:18:\"sebastian/exporter\";s:10:\"\0*\0version\";s:5:\"6.3.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:58:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\exporter\";}s:22:\"sebastian/global-state\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:22:\"sebastian/global-state\";s:10:\"\0*\0version\";s:5:\"7.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:62:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\global-state\";}s:23:\"sebastian/lines-of-code\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:23:\"sebastian/lines-of-code\";s:10:\"\0*\0version\";s:5:\"3.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:63:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\lines-of-code\";}s:27:\"sebastian/object-enumerator\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:27:\"sebastian/object-enumerator\";s:10:\"\0*\0version\";s:5:\"6.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:67:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\object-enumerator\";}s:26:\"sebastian/object-reflector\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:26:\"sebastian/object-reflector\";s:10:\"\0*\0version\";s:5:\"4.0.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:66:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\object-reflector\";}s:27:\"sebastian/recursion-context\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:27:\"sebastian/recursion-context\";s:10:\"\0*\0version\";s:5:\"6.0.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:67:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\recursion-context\";}s:14:\"sebastian/type\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:14:\"sebastian/type\";s:10:\"\0*\0version\";s:5:\"5.1.3\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:54:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\type\";}s:17:\"sebastian/version\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"sebastian/version\";s:10:\"\0*\0version\";s:5:\"5.0.2\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\sebastian\\version\";}s:28:\"staabm/side-effects-detector\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:28:\"staabm/side-effects-detector\";s:10:\"\0*\0version\";s:5:\"1.0.5\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:68:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\staabm\\side-effects-detector\";}s:12:\"symfony/yaml\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:12:\"symfony/yaml\";s:10:\"\0*\0version\";s:6:\"7.4.20\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:52:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\symfony\\yaml\";}s:35:\"ta-tikoma/phpunit-architecture-test\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:35:\"ta-tikoma/phpunit-architecture-test\";s:10:\"\0*\0version\";s:5:\"0.8.7\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:75:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\ta-tikoma\\phpunit-architecture-test\";}s:17:\"theseer/tokenizer\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:17:\"theseer/tokenizer\";s:10:\"\0*\0version\";s:5:\"1.3.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:57:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\theseer\\tokenizer\";}s:16:\"webmozart/assert\";O:22:\"Laravel\\Roster\\Package\":7:{s:7:\"\0*\0name\";s:16:\"webmozart/assert\";s:10:\"\0*\0version\";s:5:\"2.4.1\";s:9:\"\0*\0source\";r:8;s:6:\"\0*\0dev\";b:1;s:9:\"\0*\0direct\";b:0;s:13:\"\0*\0constraint\";s:0:\"\";s:7:\"\0*\0path\";s:56:\"C:\\xampp\\htdocs\\COLLECTA\\backend\\vendor\\webmozart\\assert\";}}s:11:\"\0*\0packages\";O:32:\"Laravel\\Roster\\PackageCollection\":2:{s:8:\"\0*\0items\";a:139:{i:0;r:5;i:1;r:13;i:2;r:21;i:3;r:29;i:4;r:37;i:5;r:45;i:6;r:53;i:7;r:61;i:8;r:69;i:9;r:77;i:10;r:85;i:11;r:93;i:12;r:101;i:13;r:109;i:14;r:117;i:15;r:125;i:16;r:133;i:17;r:141;i:18;r:149;i:19;r:157;i:20;r:165;i:21;r:173;i:22;r:181;i:23;r:189;i:24;r:197;i:25;r:205;i:26;r:213;i:27;r:221;i:28;r:229;i:29;r:237;i:30;r:245;i:31;r:253;i:32;r:261;i:33;r:269;i:34;r:277;i:35;r:285;i:36;r:293;i:37;r:301;i:38;r:309;i:39;r:317;i:40;r:325;i:41;r:333;i:42;r:341;i:43;r:349;i:44;r:357;i:45;r:365;i:46;r:373;i:47;r:381;i:48;r:389;i:49;r:397;i:50;r:405;i:51;r:413;i:52;r:421;i:53;r:429;i:54;r:437;i:55;r:445;i:56;r:453;i:57;r:461;i:58;r:469;i:59;r:477;i:60;r:485;i:61;r:493;i:62;r:501;i:63;r:509;i:64;r:517;i:65;r:525;i:66;r:533;i:67;r:541;i:68;r:549;i:69;r:557;i:70;r:565;i:71;r:573;i:72;r:581;i:73;r:589;i:74;r:597;i:75;r:605;i:76;r:613;i:77;r:621;i:78;r:629;i:79;r:637;i:80;r:645;i:81;r:653;i:82;r:661;i:83;r:669;i:84;r:677;i:85;r:685;i:86;r:693;i:87;r:701;i:88;r:709;i:89;r:717;i:90;r:725;i:91;r:733;i:92;r:741;i:93;r:749;i:94;r:757;i:95;r:765;i:96;r:773;i:97;r:781;i:98;r:789;i:99;r:797;i:100;r:805;i:101;r:813;i:102;r:821;i:103;r:829;i:104;r:837;i:105;r:845;i:106;r:853;i:107;r:861;i:108;r:869;i:109;r:877;i:110;r:885;i:111;r:893;i:112;r:901;i:113;r:909;i:114;r:917;i:115;r:925;i:116;r:933;i:117;r:941;i:118;r:949;i:119;r:957;i:120;r:965;i:121;r:973;i:122;r:981;i:123;r:989;i:124;r:997;i:125;r:1005;i:126;r:1013;i:127;r:1021;i:128;r:1029;i:129;r:1037;i:130;r:1045;i:131;r:1053;i:132;r:1061;i:133;r:1069;i:134;r:1077;i:135;r:1085;i:136;r:1093;i:137;r:1101;i:138;r:1109;}s:28:\"\0*\0escapeWhenCastingToString\";b:0;}}s:2:\"js\";O:37:\"Laravel\\Roster\\Ecosystems\\JsEcosystem\":3:{s:9:\"\0*\0byName\";a:0:{}s:11:\"\0*\0packages\";O:32:\"Laravel\\Roster\\PackageCollection\":2:{s:8:\"\0*\0items\";a:0:{}s:28:\"\0*\0escapeWhenCastingToString\";b:0;}s:17:\"\0*\0packageManager\";N;}s:6:\"stacks\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:1:{i:0;E:30:\"Laravel\\Roster\\Enums\\Stack:Api\";}}s:21:\"browserTestFrameworks\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}s:9:\"frontends\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}s:6:\"agents\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:1:{i:0;E:32:\"Laravel\\Roster\\Enums\\Agent:Codex\";}}s:7:\"editors\";O:30:\"Laravel\\Roster\\Support\\EnumSet\":1:{s:8:\"\0*\0cases\";a:0:{}}}', 1794837417);
INSERT INTO `cache` (`key`, `value`, `expiration`) VALUES
('toky-c@commune.mg|127.0.0.1', 'i:1;', 1794730463),
('toky-c@commune.mg|127.0.0.1:timer', 'i:1794730463;', 1794730463);

-- --------------------------------------------------------

--
-- Structure de la table `cache_locks`
--

CREATE TABLE `cache_locks` (
  `key` varchar(255) NOT NULL,
  `owner` varchar(255) NOT NULL,
  `expiration` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `communes`
--

CREATE TABLE `communes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `communes`
--

INSERT INTO `communes` (`id`, `nom`, `description`, `created_at`, `updated_at`) VALUES
(1, 'Commune Ankadikely Ilafy', 'Commune rurale située dans le district d\'Antananarivo Avaradrano, région Analamanga, Madagascar.', '2026-11-13 05:22:27', '2026-11-13 05:22:27');

-- --------------------------------------------------------

--
-- Structure de la table `contribuables`
--

CREATE TABLE `contribuables` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `reference` varchar(255) NOT NULL,
  `raison_sociale` varchar(255) DEFAULT NULL,
  `cin` varchar(255) DEFAULT NULL,
  `nif` varchar(255) DEFAULT NULL,
  `stat` varchar(255) DEFAULT NULL,
  `telephone` varchar(255) DEFAULT NULL,
  `adresse` text DEFAULT NULL,
  `fokontany_id` bigint(20) UNSIGNED DEFAULT NULL,
  `contribuables_type_id` bigint(20) UNSIGNED DEFAULT NULL,
  `zone_id` bigint(20) UNSIGNED DEFAULT NULL,
  `marche_id` bigint(20) UNSIGNED DEFAULT NULL,
  `activite` varchar(255) DEFAULT NULL,
  `emplacement` varchar(255) DEFAULT NULL,
  `date_inscription` date DEFAULT NULL,
  `statut` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `surface` decimal(12,2) DEFAULT NULL,
  `nombre_unites` int(10) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `contribuables`
--

INSERT INTO `contribuables` (`id`, `user_id`, `reference`, `raison_sociale`, `cin`, `nif`, `stat`, `telephone`, `adresse`, `fokontany_id`, `contribuables_type_id`, `zone_id`, `marche_id`, `activite`, `emplacement`, `date_inscription`, `statut`, `created_at`, `updated_at`, `surface`, `nombre_unites`) VALUES
(3, 7, 'CLT-C-002', 'Élevage Soa Fianatra', '10220931985', '500156987', '46900 11 2014 0 00596', '0346135654', 'ID 2 Ankadivory, ilafy', 14, 6, 1, 1, 'vendeuse', 'magasin', '2026-11-14', 'actif', '2026-11-14 07:46:41', '2026-11-17 08:46:37', NULL, NULL),
(4, 8, 'CLT-C-0003', NULL, '10220031983', NULL, NULL, '0343433434', 'ID287 Ankadivory Ilafy', 14, 6, 1, 1, 'Eleveur', 'Maison', '2026-11-15', 'actif', '2026-11-15 06:09:16', '2026-11-16 07:20:12', NULL, NULL),
(5, 9, 'CLT-C-0004', 'NOMIA', '10220931984', '501123456', '56101 15 2019 0 00321', '037 40 888 45', 'ID 233 Ankadivory, Ilafy', 14, 3, 1, 1, 'vendeuse', 'magasin', '2026-11-10', 'actif', '2026-11-16 11:02:37', '2026-11-17 08:47:41', NULL, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `contribuables_types`
--

CREATE TABLE `contribuables_types` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `description` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `created_by` bigint(20) UNSIGNED DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `contribuables_types`
--

INSERT INTO `contribuables_types` (`id`, `nom`, `description`, `created_at`, `updated_at`, `created_by`) VALUES
(1, 'Particuliers', 'Résidents, propriétaires, occupants', '2026-11-13 05:32:48', '2026-11-13 05:32:48', NULL),
(2, 'Commerçants', 'Épiciers, grossistes, détaillants', '2026-11-13 05:33:16', '2026-11-13 05:33:16', NULL),
(3, 'Vendeurs', 'Vendeurs de marché, vendeurs ambulants', '2026-11-13 05:33:34', '2026-11-13 05:33:34', NULL),
(4, 'Artisans', 'Menuisiers, couturiers, forgerons', '2026-11-13 05:33:58', '2026-11-13 05:33:58', NULL),
(5, 'Agriculture', 'Agriculteurs, cultivateurs, producteurs', '2026-11-13 05:34:27', '2026-11-13 05:34:27', NULL),
(6, 'Élevage', 'Éleveurs de bovins, porcs, volailles', '2026-11-13 05:34:48', '2026-11-13 05:34:48', NULL),
(7, 'Hébergement', 'Hôtels, auberges, maisons d\'hôtes', '2026-11-13 05:35:17', '2026-11-13 05:35:17', NULL),
(8, 'Transport', 'Taxis, transporteurs, propriétaires de véhicules concernés', '2026-11-13 05:35:51', '2026-11-13 05:35:51', NULL),
(9, 'Construction', 'Entrepreneurs, propriétaires de bâtiments', '2026-11-13 05:36:11', '2026-11-13 05:36:11', NULL);

-- --------------------------------------------------------

--
-- Structure de la table `contribuable_change_requests`
--

CREATE TABLE `contribuable_change_requests` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `proposed_changes` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`proposed_changes`)),
  `status` varchar(255) NOT NULL DEFAULT 'pending',
  `reviewed_by` bigint(20) UNSIGNED DEFAULT NULL,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `contribuable_change_requests`
--

INSERT INTO `contribuable_change_requests` (`id`, `user_id`, `proposed_changes`, `status`, `reviewed_by`, `reviewed_at`, `rejection_reason`, `created_at`, `updated_at`) VALUES
(4, 9, '{\"raison_sociale\":\"NOMIA\",\"cin\":\"10220931984\",\"nif\":\"24\",\"stat\":\"KN\",\"telephone\":\"0343433430\",\"adresse\":\"ID 233 Ankadivory, Ilafy\",\"fokontany_id\":14,\"contribuables_type_id\":3,\"zone_id\":1,\"marche_id\":1,\"activite\":\"vendeuse\",\"emplacement\":\"magasin\",\"surface\":null,\"nombre_unites\":null,\"date_inscription\":\"2026-11-10\",\"statut\":\"actif\"}', 'approved', 2, '2026-11-16 13:04:27', NULL, '2026-11-16 11:05:03', '2026-11-16 13:04:27'),
(5, 7, '[]', 'rejected', 2, '2026-11-16 18:40:43', NULL, '2026-11-16 18:40:17', '2026-11-16 18:40:43'),
(6, 7, '{\"user_nom\":\"ANDRIAMANANA\",\"user_prenom\":\"Naivo Jean Paule\",\"user_email\":\"naivo@commune.mg\"}', 'approved', 2, '2026-11-17 04:30:12', NULL, '2026-11-17 04:29:42', '2026-11-17 04:30:12');

-- --------------------------------------------------------

--
-- Structure de la table `controles`
--

CREATE TABLE `controles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `client_operation_id` char(36) NOT NULL,
  `agent_id` bigint(20) UNSIGNED NOT NULL,
  `contribuable_id` bigint(20) UNSIGNED NOT NULL,
  `qr_code` varchar(80) NOT NULL,
  `statut` varchar(30) NOT NULL,
  `observation` text DEFAULT NULL,
  `latitude` decimal(10,7) DEFAULT NULL,
  `longitude` decimal(10,7) DEFAULT NULL,
  `effectue_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `synchronise_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `controles`
--

INSERT INTO `controles` (`id`, `client_operation_id`, `agent_id`, `contribuable_id`, `qr_code`, `statut`, `observation`, `latitude`, `longitude`, `effectue_at`, `synchronise_at`, `created_at`, `updated_at`) VALUES
(1, '3d73db3c-c425-4a46-ae14-511fc892fd11', 1, 9, 'HTK-QR-WCRBHFV9WZG6', 'conforme', 'Cette contribuable est bien dans la liste', NULL, NULL, '2026-11-16 18:14:24', '2026-11-16 18:14:24', '2026-11-16 18:14:24', '2026-11-16 18:14:24'),
(2, 'b5e0e3be-f31c-4948-80d9-fb5f21a3ede7', 1, 7, 'HTK-QR-S39WCZJCUTQM', 'non_identifie', 'Marihina fa tsy maintsy mandefa ireo hetra Izay namen a Anao ianao anao', NULL, NULL, '2026-11-16 18:33:23', '2026-11-16 18:33:23', '2026-11-16 18:33:23', '2026-11-16 18:33:23'),
(3, '92463012-ed62-4c4d-95a5-f733e324eb86', 1, 7, 'HTK-QR-S39WCZJCUTQM', 'conforme', 'Contribuable au norme', NULL, NULL, '2026-11-16 19:35:19', '2026-11-16 19:35:19', '2026-11-16 19:35:19', '2026-11-16 19:35:19');

-- --------------------------------------------------------

--
-- Structure de la table `ecritures_comptables`
--

CREATE TABLE `ecritures_comptables` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `obligation_id` bigint(20) UNSIGNED NOT NULL,
  `exoneration_id` bigint(20) UNSIGNED NOT NULL,
  `enregistre_par` bigint(20) UNSIGNED NOT NULL,
  `montant` decimal(15,2) NOT NULL,
  `libelle` text NOT NULL,
  `date_ecriture` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `ecritures_comptables`
--

INSERT INTO `ecritures_comptables` (`id`, `obligation_id`, `exoneration_id`, `enregistre_par`, `montant`, `libelle`, `date_ecriture`, `created_at`, `updated_at`) VALUES
(1, 6, 1, 3, 6000.00, 'Exonération total : ddgdfgfgjgutrutyrtyh', '2026-11-16 09:54:09', '2026-11-16 09:54:09', '2026-11-16 09:54:09');

-- --------------------------------------------------------

--
-- Structure de la table `emplacements`
--

CREATE TABLE `emplacements` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(50) NOT NULL,
  `libelle` varchar(150) NOT NULL,
  `type` varchar(50) NOT NULL DEFAULT 'emplacement',
  `description` text DEFAULT NULL,
  `zone_id` bigint(20) UNSIGNED NOT NULL,
  `marche_id` bigint(20) UNSIGNED DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `exonerations`
--

CREATE TABLE `exonerations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `obligation_id` bigint(20) UNSIGNED NOT NULL,
  `motif` text NOT NULL,
  `type_exoneration` enum('total','partielle') NOT NULL,
  `montant_exonere` decimal(15,2) NOT NULL,
  `date_demande` date NOT NULL,
  `statut` enum('en_attente','approuvee','rejetee') NOT NULL DEFAULT 'en_attente',
  `demande_par` bigint(20) UNSIGNED NOT NULL,
  `approuve_par` bigint(20) UNSIGNED DEFAULT NULL,
  `date_decision` timestamp NULL DEFAULT NULL,
  `inscrit_par` bigint(20) UNSIGNED DEFAULT NULL,
  `date_inscription_comptable` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `document_path` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `exonerations`
--

INSERT INTO `exonerations` (`id`, `obligation_id`, `motif`, `type_exoneration`, `montant_exonere`, `date_demande`, `statut`, `demande_par`, `approuve_par`, `date_decision`, `inscrit_par`, `date_inscription_comptable`, `created_at`, `updated_at`, `document_path`) VALUES
(1, 6, 'ddgdfgfgjgutrutyrtyh', 'total', 6000.00, '2026-11-16', 'approuvee', 7, 2, '2026-11-16 09:48:23', 3, '2026-11-16 09:54:09', '2026-11-16 09:39:35', '2026-11-16 10:08:01', 'contribuables/7/exonerations/demande-1.pdf'),
(2, 11, 'Ghfkgfryhb', 'total', 2500.00, '2026-11-16', 'rejetee', 7, 2, '2026-11-16 19:31:15', NULL, NULL, '2026-11-16 19:30:16', '2026-11-16 19:31:15', 'contribuables/7/exonerations/demande-2.pdf'),
(3, 11, 'J\'ai pas d\'argent', 'total', 2500.00, '2026-11-17', 'en_attente', 7, NULL, NULL, NULL, NULL, '2026-11-17 04:50:47', '2026-11-17 04:50:52', 'contribuables/7/exonerations/demande-3.pdf');

-- --------------------------------------------------------

--
-- Structure de la table `failed_jobs`
--

CREATE TABLE `failed_jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `uuid` varchar(255) NOT NULL,
  `connection` text NOT NULL,
  `queue` text NOT NULL,
  `payload` longtext NOT NULL,
  `exception` longtext NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `fokontany`
--

CREATE TABLE `fokontany` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `fokontany`
--

INSERT INTO `fokontany` (`id`, `nom`, `created_at`, `updated_at`) VALUES
(1, 'Ambohibe', '2026-11-13 05:23:37', '2026-11-13 05:23:37'),
(2, 'Ambohipanja', '2026-11-13 05:23:44', '2026-11-13 05:23:44'),
(3, 'Ambohitraina', '2026-11-13 05:23:51', '2026-11-13 05:23:51'),
(4, 'Ambohitrarahaba', '2026-11-13 05:24:01', '2026-11-13 05:24:01'),
(5, 'Andafiavaratra', '2026-11-13 05:24:16', '2026-11-13 05:24:16'),
(6, 'Andranovelona', '2026-11-13 05:24:24', '2026-11-13 05:24:24'),
(7, 'Andrononobe', '2026-11-13 05:24:33', '2026-11-13 05:24:33'),
(8, 'Ankadikely', '2026-11-13 05:24:41', '2026-11-13 05:24:41'),
(9, 'Antanandrano', '2026-11-13 05:24:51', '2026-11-13 05:24:51'),
(10, 'Antanetibe', '2026-11-13 05:25:01', '2026-11-13 05:25:01'),
(11, 'Antsahamarofoza', '2026-11-13 05:25:11', '2026-11-13 05:25:11'),
(12, 'Antsampandrano', '2026-11-13 05:25:20', '2026-11-13 05:25:20'),
(13, 'Belanitra', '2026-11-13 05:25:28', '2026-11-13 05:25:28'),
(14, 'Ilafy', '2026-11-13 05:25:37', '2026-11-13 05:25:37'),
(15, 'Manazary', '2026-11-13 05:25:48', '2026-11-13 05:25:48'),
(16, 'Mandrosoa', '2026-11-13 05:25:58', '2026-11-13 05:25:58'),
(17, 'Manjaka', '2026-11-13 05:26:06', '2026-11-13 05:26:06'),
(18, 'Masinandriana', '2026-11-13 05:26:15', '2026-11-13 05:26:15');

-- --------------------------------------------------------

--
-- Structure de la table `jobs`
--

CREATE TABLE `jobs` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `queue` varchar(255) NOT NULL,
  `payload` longtext NOT NULL,
  `attempts` tinyint(3) UNSIGNED NOT NULL,
  `reserved_at` int(10) UNSIGNED DEFAULT NULL,
  `available_at` int(10) UNSIGNED NOT NULL,
  `created_at` int(10) UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `job_batches`
--

CREATE TABLE `job_batches` (
  `id` varchar(255) NOT NULL,
  `name` varchar(255) NOT NULL,
  `total_jobs` int(11) NOT NULL,
  `pending_jobs` int(11) NOT NULL,
  `failed_jobs` int(11) NOT NULL,
  `failed_job_ids` longtext NOT NULL,
  `options` mediumtext DEFAULT NULL,
  `cancelled_at` int(11) DEFAULT NULL,
  `created_at` int(11) NOT NULL,
  `finished_at` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `marches`
--

CREATE TABLE `marches` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `marches`
--

INSERT INTO `marches` (`id`, `nom`, `created_at`, `updated_at`) VALUES
(1, 'Tsena Sabotsy Namehana', '2026-11-13 05:36:46', '2026-11-13 05:36:46');

-- --------------------------------------------------------

--
-- Structure de la table `migrations`
--

CREATE TABLE `migrations` (
  `id` int(10) UNSIGNED NOT NULL,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `migrations`
--

INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES
(1, '0001_01_01_000000_create_users_table', 1),
(2, '0001_01_01_000001_create_cache_table', 1),
(3, '0001_01_01_000002_create_jobs_table', 1),
(4, '2026_09_04_120031_create_personal_access_tokens_table', 1),
(5, '2026_09_11_201529_add_is_active_to_users_table', 1),
(6, '2026_09_13_142537_create_contribuable_types_table', 1),
(7, '2026_09_13_151727_create_fokontany_table', 1),
(8, '2026_09_13_160000_create_contribuables_table', 1),
(9, '2026_09_13_170000_add_contribuable_type_foreign_key_to_contribuables_table', 1),
(10, '2026_09_13_172100_update_users_roles_and_add_is_active_to_users_table', 1),
(11, '2026_09_13_173506_create_roles_table', 1),
(12, '2026_09_13_174652_create_permissions_table', 1),
(13, '2026_09_14_022008_create_role_permissions_table', 1),
(14, '2026_09_20_115017_create_paiements_table', 1),
(15, '2026_09_20_121510_create_transactions_table', 1),
(16, '2026_09_20_124346_create_recus_table', 1),
(17, '2026_09_20_163327_create_qr_codes_table', 1),
(18, '2026_09_22_113542_add_user_id_to_contribuables_table', 1),
(19, '2026_09_25_100524_remove_nom_prenom_from_contribuables_table', 1),
(20, '2026_09_25_114026_create_zones_table', 1),
(21, '2026_09_25_114227_create_marches_table', 1),
(22, '2026_09_29_201444_create_periodicites_table', 1),
(23, '2026_09_29_201445_create_taxes_table', 1),
(24, '2026_09_29_201447_create_affectations_table', 1),
(25, '2026_09_29_201449_create_obligations_table', 1),
(26, '2026_09_29_201450_add_obligation_foreign_key_to_paiements_table', 1),
(27, '2026_10_12_000000_create_agent_zone_assignments_table', 1),
(28, '2026_10_12_000001_add_calculation_fields_to_taxes_and_contribuables', 1),
(29, '2026_10_12_000001_create_controles_table', 1),
(30, '2026_10_12_000002_add_stand_day_calculation', 1),
(31, '2026_10_12_000002_add_tax_target_reference_ids', 1),
(32, '2026_10_12_000002_create_audit_logs_table', 1),
(33, '2026_10_12_000003_create_notification_tables', 1),
(34, '2026_10_12_000004_create_contribuable_change_requests_table', 1),
(35, '2026_10_13_000000_create_emplacements_table', 1),
(36, '2026_10_13_120000_add_mock_mobile_money_details_to_transactions_table', 1),
(37, '2026_10_13_135248_create_exonerations_and_recouvrements_tables', 1),
(38, '2026_10_13_150000_restrict_mobile_money_initiation_to_contributors', 1),
(39, '2026_10_13_163700_restrict_staff_creation_permissions', 1),
(40, '2026_10_14_091657_remove_recouvrements_and_update_qr_permissions', 1),
(41, '2026_10_14_100141_create_agents_table_and_repoint_agent_relations', 1),
(42, '2026_11_05_000001_move_tax_configuration_to_affectations', 1),
(43, '2026_11_06_000001_add_common_query_indexes', 1),
(44, '2026_11_13_093800_create_communes_table', 1),
(45, '2026_11_14_065619_add_created_by_to_contribuables_types_table', 2),
(46, '2026_11_14_102900_add_calculation_quantities_to_affectations_table', 3),
(47, '2026_11_13_130000_add_flexible_tax_calculation_snapshots', 4),
(48, '2026_11_14_112400_add_cash_collection_support', 5),
(49, '2026_11_14_115959_add_motif_refus_to_paiements_table', 6),
(50, '2026_11_14_124306_add_bank_transfer_details_to_paiements_table', 7),
(51, '2026_11_13_132000_add_reference_price_to_affectations', 8),
(52, '2026_11_15_000001_add_periodic_tax_options_to_taxes', 8),
(53, '2026_11_15_000002_add_calculation_rules_to_taxes_and_affectations', 9),
(54, '2026_11_15_000003_allow_cancelled_mobile_money_transactions', 10),
(55, '2026_11_15_094518_change_taxes_base_calcul_to_string', 11),
(56, '2026_11_16_155337_add_document_path_to_exonerations_table', 12),
(57, '2026_11_16_162647_add_staff_references_to_users_table', 13),
(58, '2026_11_16_165038_update_staff_reference_format', 14),
(59, '2026_11_16_182819_standardize_transaction_receipt_tax_obligation_references', 15);

-- --------------------------------------------------------

--
-- Structure de la table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `type` varchar(255) NOT NULL,
  `notifiable_type` varchar(255) NOT NULL,
  `notifiable_id` bigint(20) UNSIGNED NOT NULL,
  `data` text NOT NULL,
  `read_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `notifications`
--

INSERT INTO `notifications` (`id`, `type`, `notifiable_type`, `notifiable_id`, `data`, `read_at`, `created_at`, `updated_at`) VALUES
('0162dd4e-07e2-4d21-8066-53d41c43e7f9', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-14 06:07:13', '2026-11-16 10:47:55'),
('0305ed9a-c49d-413e-a018-01a4433566ec', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 04:06:15', '2026-11-17 09:50:26'),
('0311c89c-b05d-451f-a128-583c4d0e70b8', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-16 19:31:49', '2026-11-17 09:50:26'),
('0393e579-92f5-459a-8a35-59e6e04ce618', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 14:21:55', '2026-11-17 09:50:26'),
('03d0136e-f471-49ab-af98-5599637fb0d4', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Modification du compte \\u00e0 approuver\",\"message\":\"Un contribuable a demand\\u00e9 la modification de son nom ou de son adresse e-mail.\",\"change_request_id\":5,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-17 04:31:17', '2026-11-16 18:40:17', '2026-11-17 04:31:17'),
('058e69e7-a13e-475d-a25d-282556ff3528', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 2, '{\"title\":\"Demande d\\u2019exon\\u00e9ration \\u00e0 examiner\",\"message\":\"Un contribuable a soumis une demande motiv\\u00e9e pour une obligation fiscale.\",\"exoneration_id\":3,\"status\":\"en_attente\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-17 04:50:52', '2026-11-17 04:50:52'),
('061cc1ac-9276-4e6f-83e8-3b506132ae65', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 07:22:36', '2026-11-16 10:47:55'),
('0aaba90a-6318-4030-9ce7-5a32d6369656', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Vololona RAZANAKOLONA.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-16 18:07:31', '2026-11-17 09:50:26'),
('0ad6e671-8382-4a48-b4a5-9fff76ef12ab', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:38:24', '2026-11-16 10:47:55'),
('0ec9325c-3316-4748-97a9-f3c30fd469b5', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Nouvelle demande de modification\",\"message\":\"Un contribuable a soumis des informations \\u00e0 v\\u00e9rifier et approuver.\",\"change_request_id\":3,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-16 15:49:09', '2026-11-16 10:55:15', '2026-11-16 15:49:09'),
('0ecb3976-a5bb-4032-88ce-c692e479a31b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 09:21:38', '2026-11-16 10:47:55'),
('116dc2e4-b8ae-4bcf-a607-56d4ca7fb830', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-17 08:11:54', '2026-11-17 09:50:26'),
('12395e2c-e495-4458-bc18-259a3d719a4f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 02:23:51', '2026-11-16 10:47:55'),
('125d649c-a6e5-4c58-af2f-b0f234ee1e8b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 09:48:36', '2026-11-16 10:47:55'),
('14a388ca-7951-489a-9cbb-bed2d91784fe', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 04:19:44', '2026-11-17 09:50:26'),
('1741c0c6-d39e-46c1-a2c2-d6881b600bde', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-14 08:52:09', '2026-11-16 10:47:55'),
('17793563-3a2e-442a-8bc7-cd5313f4a578', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 10:22:23', '2026-11-16 10:47:55'),
('1a1f42d3-4ec8-431c-8ba5-3e866c4ea5c0', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 07:42:02', '2026-11-16 10:47:55'),
('1bb92a18-e4b5-43ac-ba84-c3e5d46152d0', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Natolotra Kezia TSARAZAZA.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 07:12:23', '2026-11-17 09:50:26'),
('1c624678-4e78-4643-8505-d854c36f4153', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 07:29:46', '2026-11-16 10:47:55'),
('20140fba-e7d5-4666-976c-51d9dfa46e99', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 18:35:35', '2026-11-17 09:50:26'),
('21c3dd06-c885-4cd0-887a-73d2ccc429df', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 4, '{\"title\":\"Modification approuv\\u00e9e\",\"message\":\"Le responsable de la commune a approuv\\u00e9 votre demande de modification.\",\"change_request_id\":2,\"status\":\"approved\",\"url\":\"\\/contribuable\\/4\"}', NULL, '2026-11-16 07:42:16', '2026-11-16 07:42:16'),
('22d7121e-49b4-4b8f-baf0-8289013dbd91', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-15 05:27:34', '2026-11-16 10:47:55'),
('238aaadd-8911-4b73-8493-ca76fc9e98f1', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 18:23:44', '2026-11-17 09:50:26'),
('24cb9dc7-9f37-48a5-ad55-aabe6ea324bc', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 19:04:54', '2026-11-17 09:50:26'),
('25310fde-320c-46bf-ae02-e992ec7bdb50', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 18:20:16', '2026-11-17 09:50:26'),
('25b4154d-7554-49a2-9bbf-943e452f542b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', NULL, '2026-11-19 06:56:13', '2026-11-19 06:56:13'),
('262a84b2-abd6-4fd4-a72d-2e0e9a0fec58', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 08:11:01', '2026-11-17 09:50:26'),
('2698517e-ca43-49d3-bbce-36cc410041f9', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Kely NAIVO.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 04:25:30', '2026-11-17 09:50:26'),
('2a567ca7-6d4c-4324-b439-07f6035d9604', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 08:23:59', '2026-11-16 10:47:55'),
('2b5bf559-6db1-486f-b420-ceafb6b99fd2', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 16:24:56', '2026-11-17 09:50:26'),
('2d32f48c-4f74-4265-8464-7a00ce28eba9', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 3, '{\"type\":\"payment.cash.validation_requested\",\"title\":\"Famindram-bola tokony hankatoavina\",\"message\":\"Nampandre i jean RAKOTO fa nafindra ho an\\u2019i TSARAZAZA Natolotra Kezia ny 12 000 Ar. Laharana: Dbfuev.\",\"payment_id\":10,\"montant\":12000,\"statut\":\"pending\",\"motif_refus\":null,\"reference_virement\":\"Dbfuev\",\"montant_virement\":\"12000.00\",\"agent\":\"jean RAKOTO\",\"contribuable\":\"TSARAZAZA Natolotra Kezia\",\"taxe\":\"Taxe d\\u2019emplacement au march\\u00e9\",\"url\":\"\\/paiements\"}', NULL, '2026-11-17 07:02:16', '2026-11-17 07:02:16'),
('3120d96f-884e-45aa-92d4-03310208fd7e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 08:59:29', '2026-11-16 10:47:55'),
('312a73ad-4705-4680-91ee-b3aeb085e50d', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 3, '{\"type\":\"payment.cash.validation_requested\",\"title\":\"Validation d\\u2019un paiement en esp\\u00e8ces\",\"message\":\"jean rakoto demande la validation de 100 Ar encaiss\\u00e9s aupr\\u00e8s de ANDRIAMANANTENA Toky.\",\"payment_id\":4,\"montant\":100,\"statut\":\"pending\",\"agent\":\"jean rakoto\",\"contribuable\":\"ANDRIAMANANTENA Toky\",\"taxe\":\"fjnd\",\"url\":\"\\/paiements\"}', NULL, '2026-11-14 08:59:52', '2026-11-14 08:59:52'),
('32b4f578-3367-4ec7-9b81-a40e72e90b1c', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:23:22', '2026-11-16 10:47:55'),
('358fe33e-3e06-4ec6-ae71-7b9ff0202bd8', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Natolotra Kezia TSARAZAZA.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 08:13:53', '2026-11-17 09:50:26'),
('35983d7e-1f5b-4a85-8ec4-44e99f79477f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 11:02:53', '2026-11-17 09:50:26'),
('39dd375b-f926-4ddb-adbe-c6c2645b9c18', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 08:52:56', '2026-11-16 10:47:55'),
('3b29f459-8b9f-4685-97ce-e82828ac4bab', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 3, '{\"title\":\"Exon\\u00e9ration approuv\\u00e9e \\u00e0 comptabiliser\",\"message\":\"Une exon\\u00e9ration approuv\\u00e9e attend son inscription dans le livre de comptes.\",\"exoneration_id\":1,\"status\":\"a_comptabiliser\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-16 09:48:23', '2026-11-16 09:48:23'),
('3c148db9-6865-485c-8569-42deaf73fe25', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 15:07:08', '2026-11-17 09:50:26'),
('3c312718-b6cd-4b2e-a5ea-bcd94481e5a5', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 06:40:02', '2026-11-16 10:47:55'),
('3c4ab5f5-052c-44de-9d8a-9251e915e957', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i jean RAKOTO.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-17 07:06:57', '2026-11-17 09:50:26'),
('3cc97ffa-39f7-43cc-82ff-97f5955302c5', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 19:00:57', '2026-11-17 09:50:26'),
('404a630b-42d8-44cf-aa32-0accf31a2255', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-15 05:13:33', '2026-11-16 10:47:55'),
('422b87c7-fd01-46f3-ae88-0fc0b243dc9c', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 09:22:19', '2026-11-16 10:47:55'),
('428a1318-217f-4a19-867f-d17fb58fa7b0', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 07:08:48', '2026-11-16 10:47:55'),
('45af73b1-3cd5-4283-bf83-aabf05e60345', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 04:09:02', '2026-11-16 10:47:55'),
('47f2454b-5901-436f-8fb4-a35d3226f149', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 06:53:29', '2026-11-16 10:47:55'),
('482cc121-e0fe-4f17-a0fd-3a50c8782aee', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 3, '{\"type\":\"payment.cash.collection_recorded\",\"title\":\"Encaissement en attente de virement\",\"message\":\"jean RAKOTO a enregistr\\u00e9 un encaissement de 12 000 Ar aupr\\u00e8s de TSARAZAZA Natolotra Kezia. Virement attendu avant 08 h.\",\"payment_id\":10,\"montant\":12000,\"statut\":\"pending\",\"motif_refus\":null,\"reference_virement\":null,\"montant_virement\":null,\"agent\":\"jean RAKOTO\",\"contribuable\":\"TSARAZAZA Natolotra Kezia\",\"taxe\":\"Taxe d\\u2019emplacement au march\\u00e9\",\"url\":\"\\/paiements\"}', NULL, '2026-11-17 06:26:11', '2026-11-17 06:26:11'),
('489b6086-48b7-4a81-b9af-daff76b90d2d', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 9, '{\"title\":\"Modification approuv\\u00e9e\",\"message\":\"Le responsable de la commune a approuv\\u00e9 votre demande de modification.\",\"change_request_id\":4,\"status\":\"approved\",\"url\":\"\\/contribuable\\/9\"}', '2026-11-17 10:21:17', '2026-11-16 13:04:27', '2026-11-17 10:21:17'),
('493aba52-e9f0-47bd-a203-65b09743224a', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 5, '{\"type\":\"payment.cash.validated\",\"title\":\"Nankatoavina ny fandoavam-bola mivantana\",\"message\":\"Nankatoavina ny fandraisana 12 000 Ar. Vola mbola sisa: 0 Ar.\",\"payment_id\":10,\"montant\":12000,\"statut\":\"succes\",\"motif_refus\":null,\"reference_virement\":\"Dbfuev\",\"montant_virement\":\"12000.00\",\"agent\":\"jean RAKOTO\",\"contribuable\":\"TSARAZAZA Natolotra Kezia\",\"taxe\":\"Taxe d\\u2019emplacement au march\\u00e9\",\"url\":\"\\/paiements\"}', NULL, '2026-11-17 07:09:14', '2026-11-17 07:09:14'),
('4bb4827a-5d4e-43c9-a933-a527cbe8e70b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 05:26:18', '2026-11-16 10:47:55'),
('4d102aaf-a5a9-4558-84b1-a408c926ba6b', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Nouvelle demande de modification\",\"message\":\"Un contribuable a soumis des informations \\u00e0 v\\u00e9rifier et approuver.\",\"change_request_id\":2,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-16 15:49:09', '2026-11-16 07:41:47', '2026-11-16 15:49:09'),
('50ef48f9-e89f-43ee-b7b8-ed2b161376cc', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 7, '{\"title\":\"Demande d\\u2019exon\\u00e9ration refus\\u00e9e\",\"message\":\"Le responsable de la commune a refus\\u00e9 votre demande d\\u2019exon\\u00e9ration.\",\"exoneration_id\":2,\"status\":\"rejetee\",\"url\":\"\\/exonerations\"}', '2026-11-19 08:01:59', '2026-11-16 19:31:15', '2026-11-19 08:01:59'),
('536151a4-2a4b-4d67-a57e-270b1f5a6d21', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-17 06:09:47', '2026-11-17 09:50:26'),
('55031f41-b247-42bb-be67-08f9c64ca91b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 15:49:28', '2026-11-17 09:50:26'),
('55393218-668d-466f-b410-67a31aa59c44', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 15:08:07', '2026-11-17 09:50:26'),
('56b11318-45f7-421a-acc2-4ffc562f9e15', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 13:07:15', '2026-11-17 09:50:26'),
('575bfffc-340a-404d-b7b9-afc8dd5da1a2', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 09:41:01', '2026-11-16 10:47:55'),
('581cbef3-05ac-48f4-8630-6775d823d164', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 2, '{\"title\":\"Demande d\\u2019exon\\u00e9ration \\u00e0 examiner\",\"message\":\"Un contribuable a soumis une demande motiv\\u00e9e pour une obligation fiscale.\",\"exoneration_id\":2,\"status\":\"en_attente\",\"url\":\"\\/exonerations\"}', '2026-11-17 04:31:17', '2026-11-16 19:30:16', '2026-11-17 04:31:17'),
('5848a986-1334-45e9-8234-a2be68ebe57e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 10:55:46', '2026-11-17 09:50:26'),
('58c6d3e5-8ded-4ba9-b074-17e10242a3db', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 07:59:52', '2026-11-17 09:50:26'),
('597628d2-8bb3-47f7-ae89-90553228918a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 08:57:39', '2026-11-16 10:47:55'),
('5a0783a4-c053-4039-9cdf-f9cfc929560a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 14:18:50', '2026-11-17 09:50:26'),
('5ab0f5cc-a346-4119-aef5-1c4c241d8159', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 6, '{\"title\":\"Exon\\u00e9ration approuv\\u00e9e \\u00e0 comptabiliser\",\"message\":\"Une exon\\u00e9ration approuv\\u00e9e attend son inscription dans le livre de comptes.\",\"exoneration_id\":1,\"status\":\"a_comptabiliser\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-16 09:48:23', '2026-11-16 09:48:23'),
('5e778fdf-7a2e-4cbe-9c7f-4be45e11e028', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-16 09:53:50', '2026-11-16 10:47:55'),
('5faea871-b385-4298-8f65-be55417b4e82', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-15 06:33:41', '2026-11-16 10:47:55'),
('5fbc6098-0728-41f8-b65f-66ca2737a036', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 10:20:45', '2026-11-16 10:47:55'),
('62ecafaf-bafc-44f4-862b-9a0a860d0af5', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Natolotra Kezia TSARAZAZA.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 16:34:32', '2026-11-17 09:50:26'),
('65464787-6e6d-40d7-9c2f-be5610051f46', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 06:50:54', '2026-11-17 09:50:26'),
('658ceb08-ea7e-441b-a5c1-890d557a083b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 19:31:06', '2026-11-17 09:50:26'),
('667d5c25-3fa8-4329-957f-2d979139daaf', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 18:57:49', '2026-11-17 09:50:26'),
('67706647-fc67-4b16-875e-422acc780850', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 06:05:46', '2026-11-16 10:47:55'),
('6b11012c-eb62-4b3a-973e-d5bb55021360', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-14 07:47:02', '2026-11-16 10:47:55'),
('6f7e9fa2-3d5e-4a0a-87c0-997121b6788e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 04:58:04', '2026-11-16 10:47:55'),
('6ffd5ca8-32be-4ff2-bc10-a7be2723261a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 08:41:08', '2026-11-16 10:47:55'),
('711f3aef-cdb1-4e34-a93d-b28bf2185687', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:30:16', '2026-11-16 10:47:55'),
('7489fafe-d1ad-443a-b6b3-5f3f1a91aaae', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 19:21:12', '2026-11-17 09:50:26'),
('76eaa0ad-2b08-430b-a315-d850c749f32c', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 06:54:45', '2026-11-16 10:47:55'),
('77062905-42b0-49cd-adfc-8907d391e852', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Nouvelle demande de modification\",\"message\":\"Un contribuable a soumis des informations \\u00e0 v\\u00e9rifier et approuver.\",\"change_request_id\":1,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-14 05:47:31', '2026-11-14 05:42:49', '2026-11-14 05:47:31'),
('77541cf7-9da9-4d20-bc81-0c518a47df3d', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:50:15', '2026-11-16 10:47:55'),
('784eefa1-890c-426d-977d-7d062132b61b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 18:33:52', '2026-11-17 09:50:26'),
('796be880-1b7b-450f-a7e4-c1dc37c47c7b', 'App\\Notifications\\ObligationGeneratedNotification', 'App\\Models\\User', 8, '{\"type\":\"obligation.upcoming_due\",\"title\":\"Nouvelle obligation fiscale\",\"message\":\"Redevance de stationnements\",\"obligation_id\":7,\"date_echeance\":\"2026-11-17\",\"montant_du\":\"44000.00\"}', NULL, '2026-11-16 09:17:10', '2026-11-16 09:17:10'),
('7c42ddf0-e794-4b3c-9876-55b73ee5b6e3', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 6, '{\"title\":\"Demande d\\u2019exon\\u00e9ration \\u00e0 examiner\",\"message\":\"Un contribuable a soumis une demande motiv\\u00e9e pour une obligation fiscale.\",\"exoneration_id\":3,\"status\":\"en_attente\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-17 04:50:52', '2026-11-17 04:50:52'),
('7d4cb937-9adb-4132-8cde-14467f103e7f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 09:22:56', '2026-11-16 10:47:55'),
('7e896740-e3c7-4aad-b530-ed2309f40b6a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 09:48:12', '2026-11-16 10:47:55'),
('7ea5ab64-0f8b-467a-b87a-cb1f62510598', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-16 10:47:07', '2026-11-16 10:47:55'),
('80ea1308-8d6c-4418-b7bb-cdaf8c66d912', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jack BENJA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":6,\"user_name\":\"Jack BENJA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 14:19:26', '2026-11-17 09:50:26'),
('80f84a4f-0602-49aa-87f5-bd442b5c4c60', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-16 07:37:33', '2026-11-16 10:47:55'),
('82eb12c5-cfb5-4097-b539-efcc0114f1e3', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-16 19:35:36', '2026-11-17 09:50:26'),
('8489317f-82b7-4f25-8271-12892f5476b9', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 18:19:24', '2026-11-17 09:50:26'),
('8571fdec-74a5-4274-a97a-7bbe82cc67aa', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 04:50:09', '2026-11-16 10:47:55'),
('85e3dae9-4ab5-4cc9-9067-11df7f6c1ae8', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 04:48:20', '2026-11-17 09:50:26'),
('8813429c-13a8-4657-b4c5-db65f3a4c237', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-16 09:40:27', '2026-11-16 10:47:55'),
('88478a7c-fa0f-4ce1-9d17-e2c2c01038be', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 18:18:45', '2026-11-17 09:50:26'),
('8894218e-a5d9-43c6-a96a-db48bf248517', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 16:32:01', '2026-11-17 09:50:26'),
('8928330d-900c-4300-a865-74135f241fef', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:42:34', '2026-11-16 10:47:55'),
('8933cbb4-c577-45f0-8e45-a4d7648d8dcc', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 05:58:46', '2026-11-16 10:47:55'),
('89659b69-4549-485c-ad54-f3427438f8bb', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 19:33:49', '2026-11-17 09:50:26'),
('8a09e1ea-ce9e-4589-b855-8bfebec4c160', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 2, '{\"title\":\"Demande d\\u2019exon\\u00e9ration \\u00e0 examiner\",\"message\":\"Un contribuable a soumis une demande motiv\\u00e9e pour une obligation fiscale.\",\"exoneration_id\":1,\"status\":\"en_attente\",\"url\":\"\\/exonerations\"}', '2026-11-16 15:49:09', '2026-11-16 09:39:35', '2026-11-16 15:49:09'),
('8ac7452b-cfda-4384-ac4a-cb4e13fa3314', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 04:05:23', '2026-11-16 10:47:55'),
('8b7feae6-bd22-4227-8a35-8f7389e78290', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-16 05:23:35', '2026-11-16 10:47:55'),
('8c05719e-98c4-4ff9-bef4-ce91136889f4', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-16 10:21:53', '2026-11-16 10:47:55'),
('8ef43b43-563c-4596-aac6-b13c394a1d94', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 7, '{\"title\":\"Nankatoavina ny fanovana\",\"message\":\"Nankatoavin\\u2019ny tompon\\u2019andraikitry ny kaominina ny fangatahanao fanovana.\",\"change_request_id\":6,\"status\":\"approved\",\"url\":\"\\/contribuable\\/7\"}', '2026-11-19 06:56:24', '2026-11-17 04:30:12', '2026-11-19 06:56:24'),
('8ff6d7e9-22bf-4266-b1ae-ed51f2d1e0e6', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Tolotra Fabien RAJOELIARINIRINA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":10,\"user_name\":\"Tolotra Fabien RAJOELIARINIRINA\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 18:20:58', '2026-11-17 09:50:26'),
('921112ce-93b9-4fa8-9194-a5a32d98776f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Kely NAIVO.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 16:22:36', '2026-11-17 09:50:26'),
('92fe88cb-e0cb-48ab-9daf-8b90ad27114a', 'App\\Notifications\\ObligationGeneratedNotification', 'App\\Models\\User', 9, '{\"type\":\"obligation.upcoming_due\",\"title\":\"Nouvelle obligation fiscale\",\"message\":\"Droit de vente au march\\u00e9\",\"obligation_id\":8,\"date_echeance\":\"2026-11-17\",\"montant_du\":\"1500.00\"}', '2026-11-17 10:21:17', '2026-11-16 15:48:13', '2026-11-17 10:21:17'),
('939d302a-2915-49f7-b48f-fb5616892349', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 09:47:52', '2026-11-16 10:47:55'),
('9519c5ff-a812-445e-9c27-ca6abe277622', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Kely NAIVO.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 18:15:48', '2026-11-17 09:50:26'),
('957e48a0-c982-4ec0-878a-bcb6fcd56f5a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 06:06:27', '2026-11-16 10:47:55'),
('969cb70f-1f51-44e2-9314-a0c099af666f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-15 05:28:27', '2026-11-16 10:47:55'),
('96c37902-cc12-4606-ac7c-f51ab9568c2e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i jean RAKOTO.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 18:25:33', '2026-11-17 09:50:26'),
('975b8510-c40f-40b1-bf5b-03a90fecfa53', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Jean RAKOTONANDRASANA.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 07:13:37', '2026-11-17 09:50:26'),
('97e01ccc-4ab1-4b3c-acf4-9ecc74d2ca26', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-15 04:48:44', '2026-11-16 10:47:55'),
('98a05306-69e5-44bb-a209-e61cbc87427b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 16:06:45', '2026-11-17 09:50:26'),
('98a7e870-96e7-40dc-b735-2f52b7d78530', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 19:33:12', '2026-11-17 09:50:26'),
('98ec4909-6230-4f37-8266-b5bdd9ebfa69', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 06:45:19', '2026-11-16 10:47:55'),
('997f6f18-be21-4bcb-949b-597367206aef', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 4, '{\"title\":\"Modification approuv\\u00e9e\",\"message\":\"Le responsable de la commune a approuv\\u00e9 votre demande de modification.\",\"change_request_id\":3,\"status\":\"approved\",\"url\":\"\\/contribuable\\/4\"}', NULL, '2026-11-16 10:57:10', '2026-11-16 10:57:10'),
('9b25d1a6-020f-41af-ac41-4d21a69c5aa7', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 05:41:45', '2026-11-16 10:47:55'),
('9c1054f9-ebff-4083-aebf-05ac968e0755', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 13:55:51', '2026-11-17 09:50:26');
INSERT INTO `notifications` (`id`, `type`, `notifiable_type`, `notifiable_id`, `data`, `read_at`, `created_at`, `updated_at`) VALUES
('9c325f19-f6e5-4e9e-bfd1-2e5f0989dc11', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', NULL, '2026-11-17 09:52:06', '2026-11-17 09:52:06'),
('9c327bcf-237c-44cb-9806-13393cb8af53', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 13:56:18', '2026-11-17 09:50:26'),
('9cd49ea9-b62f-42c7-b111-af7cd35ef1cf', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 09:12:29', '2026-11-16 10:47:55'),
('9e3fe828-832c-4f01-9f39-68dd60d61f18', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-17 06:27:02', '2026-11-17 09:50:26'),
('9e5f7f8f-0e3c-42f5-9dd1-8b7195eba8bd', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 13:30:13', '2026-11-17 09:50:26'),
('9ec14986-37f9-460f-bb71-0e6217b61bfe', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-16 07:48:57', '2026-11-16 10:47:55'),
('a0eb0e30-d2f7-4f1b-a367-8b6a75a92c53', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Jean RAKOTONANDRASANA.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 07:12:05', '2026-11-17 09:50:26'),
('a60b8605-69f5-4704-96f5-37dd479a3600', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 08:16:18', '2026-11-16 10:47:55'),
('a6ff1951-7ea7-4417-8692-3674b7d81177', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 08:17:48', '2026-11-17 09:50:26'),
('a75ccbf5-e06a-401e-bf1a-a8deb5f4aa75', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 07:56:04', '2026-11-16 10:47:55'),
('a837760c-9856-4440-95ca-4e00c8527ef5', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i jean RAKOTO.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 18:14:57', '2026-11-17 09:50:26'),
('a83c5135-6482-46f2-ae11-8384cd5cdc24', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 09:08:05', '2026-11-16 10:47:55'),
('a900a854-a0a2-4012-8e2b-6ee68e510cd4', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-14 07:44:57', '2026-11-16 10:47:55'),
('a960bc36-1736-411b-9d54-fafe07633c93', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 9, '{\"type\":\"payment.cash.validated\",\"title\":\"Nankatoavina ny fandoavam-bola mivantana\",\"message\":\"Nankatoavina ny fandoavanao vola mivantana.\",\"payment_id\":10,\"montant\":12000,\"statut\":\"succes\",\"motif_refus\":null,\"reference_virement\":\"Dbfuev\",\"montant_virement\":\"12000.00\",\"agent\":\"jean RAKOTO\",\"contribuable\":\"TSARAZAZA Natolotra Kezia\",\"taxe\":\"Taxe d\\u2019emplacement au march\\u00e9\",\"url\":\"\\/paiements\"}', '2026-11-17 10:21:17', '2026-11-17 07:09:14', '2026-11-17 10:21:17'),
('aa29b790-af2f-4d1b-934f-28eefcb17886', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-16 19:30:31', '2026-11-17 09:50:26'),
('aacde5bf-b96e-44f7-bbc6-d33526c25f14', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-15 05:26:46', '2026-11-16 10:47:55'),
('ab10ab06-74e8-4683-993b-eee60644e8a3', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-14 07:08:33', '2026-11-16 10:47:55'),
('acedfacc-7f77-47ec-9d26-9d7eab2faae2', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-14 06:43:11', '2026-11-16 10:47:55'),
('aeeacf94-8a4e-43f9-aeec-9e3915b60704', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-14 08:27:23', '2026-11-16 10:47:55'),
('af0c14fe-4955-4dad-a4a3-d7dceca4b86b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-15 04:06:14', '2026-11-16 10:47:55'),
('afab39fe-85db-4eaf-a715-1e6238598416', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-16 14:18:16', '2026-11-17 09:50:26'),
('b013e01b-8b47-48cd-9c5d-dda4cab87714', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 15:38:55', '2026-11-17 09:50:26'),
('b1d35a3f-4ba7-47b3-89aa-8030d692b248', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 14:39:25', '2026-11-17 09:50:26'),
('b1df145d-8e53-42ef-8436-cdccd3f3312a', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Jean RAKOTONANDRASANA.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 04:29:55', '2026-11-17 09:50:26'),
('b35b46a8-bfe8-4718-8613-5e0aa1f6c6ec', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 06:07:26', '2026-11-16 10:47:55'),
('b39bf993-55bd-4098-8cff-97a5b5990a8e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-14 09:56:34', '2026-11-16 10:47:55'),
('b54c89b2-7609-459a-9bce-6caa009f180e', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 6, '{\"type\":\"payment.cash.validation_requested\",\"title\":\"Validation d\\u2019un paiement en esp\\u00e8ces\",\"message\":\"jean rakoto demande la validation de 100 Ar encaiss\\u00e9s aupr\\u00e8s de ANDRIAMANANTENA Toky.\",\"payment_id\":4,\"montant\":100,\"statut\":\"pending\",\"agent\":\"jean rakoto\",\"contribuable\":\"ANDRIAMANANTENA Toky\",\"taxe\":\"fjnd\",\"url\":\"\\/paiements\"}', NULL, '2026-11-14 08:59:52', '2026-11-14 08:59:52'),
('b59bc00d-0a99-441c-a3dc-378473f336e7', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i jean RAKOTO.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-17 06:50:24', '2026-11-17 09:50:26'),
('b5db2db8-329a-4841-9084-310418491695', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 6, '{\"title\":\"Modification du compte \\u00e0 approuver\",\"message\":\"Un contribuable a demand\\u00e9 la modification de son nom ou de son adresse e-mail.\",\"change_request_id\":6,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', NULL, '2026-11-17 04:29:42', '2026-11-17 04:29:42'),
('b5db570f-91fa-48b4-aa48-e0bf2dbd7663', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Naivo Jean Paule ANDRIAMANANA.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', NULL, '2026-11-17 09:58:59', '2026-11-17 09:58:59'),
('b6ca930e-da70-4dcd-9aeb-88d1e0eae007', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 10:54:21', '2026-11-17 09:50:26'),
('b752dd19-0da4-47cc-9e46-4a40def395f6', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 3, '{\"type\":\"payment.cash.validation_requested\",\"title\":\"Validation d\\u2019un paiement en esp\\u00e8ces\",\"message\":\"jean rakoto demande la validation de 100 Ar encaiss\\u00e9s aupr\\u00e8s de ANDRIAMANANTENA Toky.\",\"payment_id\":3,\"montant\":100,\"statut\":\"pending\",\"agent\":\"jean rakoto\",\"contribuable\":\"ANDRIAMANANTENA Toky\",\"taxe\":\"fjnd\",\"url\":\"\\/paiements\"}', '2026-11-14 08:52:41', '2026-11-14 08:51:39', '2026-11-14 08:52:41'),
('b7e37e9f-4abe-4f40-9f9f-6cdd5bc407e3', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Modification du compte \\u00e0 approuver\",\"message\":\"Un contribuable a demand\\u00e9 la modification de son nom ou de son adresse e-mail.\",\"change_request_id\":6,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-17 04:31:17', '2026-11-17 04:29:42', '2026-11-17 04:31:17'),
('b8c65361-672e-45ca-b79b-a23597a4f48f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-15 04:53:07', '2026-11-16 10:47:55'),
('bbb8685c-411d-4fa5-ac59-4db9109c54e6', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-14 06:45:34', '2026-11-16 10:47:55'),
('beaa7936-6555-4469-8b42-f754c7510b31', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-16 07:33:09', '2026-11-16 10:47:55'),
('c089430f-eb86-43ee-b223-ca3c1951a7ac', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-14 08:16:21', '2026-11-16 10:47:55'),
('c0a4c66c-1f40-4de7-ae00-e1f0e3f03881', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 7, '{\"title\":\"Modification refus\\u00e9e\",\"message\":\"Le responsable de la commune a refus\\u00e9 votre demande de modification.\",\"change_request_id\":5,\"status\":\"rejected\",\"url\":\"\\/contribuable\\/7\"}', '2026-11-16 18:40:50', '2026-11-16 18:40:43', '2026-11-16 18:40:50'),
('c2ad6d41-5346-494d-8034-c33f7100f029', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 5, '{\"type\":\"payment.cash.validated\",\"title\":\"Paiement en esp\\u00e8ces valid\\u00e9\",\"message\":\"Votre encaissement de 100 Ar a \\u00e9t\\u00e9 valid\\u00e9. Solde restant : 34 400 Ar.\",\"payment_id\":3,\"montant\":100,\"statut\":\"succes\",\"agent\":\"jean rakoto\",\"contribuable\":\"ANDRIAMANANTENA Toky\",\"taxe\":\"fjnd\",\"url\":\"\\/paiements\"}', NULL, '2026-11-14 08:52:34', '2026-11-14 08:52:34'),
('c454b6c7-8b03-4c03-97b0-ff90abc576eb', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Natolotra Kezia TSARAZAZA.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 18:12:31', '2026-11-17 09:50:26'),
('c4fe24a3-6810-4637-97a2-044d0c2fbc9a', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 7, '{\"title\":\"Demande d\\u2019exon\\u00e9ration approuv\\u00e9e\",\"message\":\"Votre demande a \\u00e9t\\u00e9 approuv\\u00e9e. La r\\u00e9duction sera appliqu\\u00e9e apr\\u00e8s son inscription comptable.\",\"exoneration_id\":1,\"status\":\"approuvee\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-16 09:48:23', '2026-11-16 09:48:23'),
('c6111b89-11a9-4593-971c-820540c5599d', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Vololona RAZANAKOLONA.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-17 09:50:26', '2026-11-16 18:17:06', '2026-11-17 09:50:26'),
('c6ca5e69-53e4-4dd8-9410-2be34c6c1b45', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 09:06:22', '2026-11-16 10:47:55'),
('c7dfe6f3-15e7-4a3a-a2b4-bdae06f01c1e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 10:07:51', '2026-11-16 10:47:55'),
('c96cf71c-2bb7-446c-9c88-b5c266d55c97', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-15 04:52:38', '2026-11-16 10:47:55'),
('cdb09ec8-b4de-4dd0-b794-aa5b6929d333', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 2, '{\"title\":\"Nouvelle demande de modification\",\"message\":\"Un contribuable a soumis des informations \\u00e0 v\\u00e9rifier et approuver.\",\"change_request_id\":4,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', '2026-11-16 13:06:03', '2026-11-16 11:05:03', '2026-11-16 13:06:03'),
('cf960587-c0df-4fc4-906b-827979959bb5', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:32:28', '2026-11-16 10:47:55'),
('cfc2b4c4-b4a4-4f47-8a68-1b71ae214bcf', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', NULL, '2026-11-17 10:24:56', '2026-11-17 10:24:56'),
('d0432f7a-3018-4793-b136-10438db38a21', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 4, '{\"title\":\"Modification refus\\u00e9e\",\"message\":\"Le responsable de la commune a refus\\u00e9 votre demande de modification.\",\"change_request_id\":1,\"status\":\"rejected\",\"url\":\"\\/contribuable\\/4\"}', '2026-11-14 05:57:48', '2026-11-14 05:47:55', '2026-11-14 05:57:48'),
('d0b3dbdf-ae97-49a9-80c4-c9ae63a0a56c', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean RAKOTO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean RAKOTO\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 16:33:40', '2026-11-17 09:50:26'),
('d10e3429-7a9b-46f0-a320-2775dce7375c', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', NULL, '2026-11-18 09:15:05', '2026-11-18 09:15:05'),
('d12d717f-4635-4329-b6c0-df7e6221e074', 'App\\Notifications\\ExonerationNotification', 'App\\Models\\User', 6, '{\"title\":\"Demande d\\u2019exon\\u00e9ration \\u00e0 examiner\",\"message\":\"Un contribuable a soumis une demande motiv\\u00e9e pour une obligation fiscale.\",\"exoneration_id\":2,\"status\":\"en_attente\",\"url\":\"\\/exonerations\"}', NULL, '2026-11-16 19:30:16', '2026-11-16 19:30:16'),
('d417facc-883a-4433-a928-915ecad8e81f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 07:10:59', '2026-11-17 09:50:26'),
('d4c37f6a-12ff-4d56-a802-4a7390bd7be2', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 07:35:33', '2026-11-16 10:47:55'),
('d5b3b9f3-b917-425b-9615-e22a7596dbed', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-17 09:50:26', '2026-11-17 09:50:03', '2026-11-17 09:50:26'),
('d60b999f-ec85-460f-b973-5cb7f0c15099', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Jean RAKOTONANDRASANA.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 16:33:22', '2026-11-17 09:50:26'),
('d67de3ec-5fff-49ff-a751-42c188160040', 'App\\Notifications\\CashPaymentNotification', 'App\\Models\\User', 6, '{\"type\":\"payment.cash.validation_requested\",\"title\":\"Validation d\\u2019un paiement en esp\\u00e8ces\",\"message\":\"jean rakoto demande la validation de 100 Ar encaiss\\u00e9s aupr\\u00e8s de ANDRIAMANANTENA Toky.\",\"payment_id\":3,\"montant\":100,\"statut\":\"pending\",\"agent\":\"jean rakoto\",\"contribuable\":\"ANDRIAMANANTENA Toky\",\"taxe\":\"fjnd\",\"url\":\"\\/paiements\"}', NULL, '2026-11-14 08:51:39', '2026-11-14 08:51:39'),
('d7464b68-7233-4936-80a2-95cc78951e75', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 07:36:29', '2026-11-16 10:47:55'),
('d8bd70bf-8fcb-423c-8e40-9f0164a206af', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 08:08:23', '2026-11-16 10:47:55'),
('db50110f-4565-4139-89fc-e6a5b5970805', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', NULL, '2026-11-17 10:01:05', '2026-11-17 10:01:05'),
('dbe2219f-3a9c-4e45-8622-d679cbb738f3', 'App\\Notifications\\ContribuableChangeNotification', 'App\\Models\\User', 6, '{\"title\":\"Modification du compte \\u00e0 approuver\",\"message\":\"Un contribuable a demand\\u00e9 la modification de son nom ou de son adresse e-mail.\",\"change_request_id\":5,\"status\":\"pending\",\"url\":\"\\/contribuable\"}', NULL, '2026-11-16 18:40:17', '2026-11-16 18:40:17'),
('dc1b9f7d-6119-42ca-ab4a-39c00872eda6', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Fidirana vaovao\",\"message\":\"Vao niditra tao amin\\u2019ny sehatra i Jean RAKOTONANDRASANA.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 04:06:33', '2026-11-17 09:50:26'),
('dc93b119-33c2-4152-994d-547dcc9e9d5b', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-14 07:14:44', '2026-11-16 10:47:55'),
('dcee8e44-ed57-4d87-a642-292a2cfc9d9f', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-16 19:21:33', '2026-11-17 09:50:26'),
('e20b4dcb-b6c4-4f93-ab94-6a40aac4f434', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-16 10:47:55', '2026-11-16 07:36:09', '2026-11-16 10:47:55'),
('e3e2fc1f-74ce-4a02-aa08-24828a590445', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-16 13:04:10', '2026-11-17 09:50:26'),
('e52bee8d-439f-48b2-b22f-0b7f18cd0a87', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 10:11:17', '2026-11-16 10:47:55'),
('e582ee6f-2961-48f9-b6dd-ca3ce8f55dc3', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Natolotra Kezia TSARAZAZA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":9,\"user_name\":\"Natolotra Kezia TSARAZAZA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 07:15:12', '2026-11-17 09:50:26'),
('e967f487-650f-4996-a495-8b4673cbc9a4', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Toky ANDRIAMANANTENA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":4,\"user_name\":\"Toky ANDRIAMANANTENA\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-14 08:58:15', '2026-11-16 10:47:55'),
('e9ac4b0f-09d2-4653-b003-389bfe7e1cb4', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-15 04:49:45', '2026-11-16 10:47:55'),
('eb405865-f02c-44a7-8ff3-eed3a7e9fd5e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Naivo Jean Paule ANDRIAMANANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Naivo Jean Paule ANDRIAMANANA\",\"user_role\":\"contribuables\"}', '2026-11-17 09:50:26', '2026-11-17 05:37:26', '2026-11-17 09:50:26'),
('eb78e6f1-b6dd-46b9-9b3d-7951eb2e72eb', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Louis Rakoto RAJEANBA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":1,\"user_name\":\"Louis Rakoto RAJEANBA\",\"user_role\":\"administrateur\"}', '2026-11-16 10:47:55', '2026-11-14 08:26:48', '2026-11-16 10:47:55'),
('f05523d3-0e0f-4c23-b75b-16aaea617082', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"jean rakoto vient de se connecter \\u00e0 la plateforme.\",\"user_id\":5,\"user_name\":\"jean rakoto\",\"user_role\":\"agent_collecteur\"}', '2026-11-16 10:47:55', '2026-11-14 08:17:01', '2026-11-16 10:47:55'),
('f3b68107-4ab4-48f2-b99f-dca0c640d7f1', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Vololona RAZANAKOLONA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":3,\"user_name\":\"Vololona RAZANAKOLONA\",\"user_role\":\"responsable_financi\\u00e8re\"}', '2026-11-16 10:47:55', '2026-11-14 09:00:04', '2026-11-16 10:47:55'),
('fc45fda4-21cf-47ce-a993-c983c2d4f97e', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Tolotra Fabien RAJOELIARINIRINA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":10,\"user_name\":\"Tolotra Fabien RAJOELIARINIRINA\",\"user_role\":\"agent_collecteur\"}', '2026-11-17 09:50:26', '2026-11-16 13:12:43', '2026-11-17 09:50:26'),
('fcbd5d86-36bd-43e2-a768-4f0f1df4bc63', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Jean RAKOTONANDRASANA vient de se connecter \\u00e0 la plateforme.\",\"user_id\":2,\"user_name\":\"Jean RAKOTONANDRASANA\",\"user_role\":\"responsable_commune\"}', '2026-11-17 09:50:26', '2026-11-17 08:33:37', '2026-11-17 09:50:26'),
('fee12587-9fa1-47ee-a85d-883c49562033', 'App\\Notifications\\UserLoginNotification', 'App\\Models\\User', 1, '{\"type\":\"user.login\",\"title\":\"Nouvelle connexion\",\"message\":\"Kely NAIVO vient de se connecter \\u00e0 la plateforme.\",\"user_id\":7,\"user_name\":\"Kely NAIVO\",\"user_role\":\"contribuables\"}', '2026-11-16 10:47:55', '2026-11-16 09:54:38', '2026-11-16 10:47:55');

-- --------------------------------------------------------

--
-- Structure de la table `obligations`
--

CREATE TABLE `obligations` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `taxe_id` bigint(20) UNSIGNED NOT NULL,
  `contribuable_id` bigint(20) UNSIGNED NOT NULL,
  `affectation_id` bigint(20) UNSIGNED DEFAULT NULL,
  `periode_debut` date NOT NULL,
  `periode_fin` date NOT NULL,
  `date_echeance` date NOT NULL,
  `montant_du` decimal(15,2) NOT NULL,
  `montant_paye` decimal(15,2) NOT NULL DEFAULT 0.00,
  `montant_exonere` decimal(15,2) NOT NULL DEFAULT 0.00,
  `penalite` decimal(15,2) NOT NULL DEFAULT 0.00,
  `statut` varchar(255) NOT NULL DEFAULT 'a_payer',
  `observations` text DEFAULT NULL,
  `motif_annulation` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `configuration_calcul` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`configuration_calcul`)),
  `reference` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `obligations`
--

INSERT INTO `obligations` (`id`, `taxe_id`, `contribuable_id`, `affectation_id`, `periode_debut`, `periode_fin`, `date_echeance`, `montant_du`, `montant_paye`, `montant_exonere`, `penalite`, `statut`, `observations`, `motif_annulation`, `created_at`, `updated_at`, `configuration_calcul`, `reference`) VALUES
(6, 8, 7, 6, '2026-11-16', '2026-11-16', '2026-11-17', 6000.00, 0.00, 6000.00, 0.00, 'exoneree', 'df', NULL, '2026-11-16 09:08:21', '2026-11-16 09:54:09', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_jours\"],\"tarif_unitaire\":\"500.00\",\"quantites\":{\"nombre_jours\":\"12\"},\"formule\":\"nombre_jours * tarif_unitaire\",\"montant_calcule\":\"6000.00\"}', 'CTL-OBL-2026-00006'),
(7, 9, 8, 8, '2026-11-16', '2026-11-16', '2026-11-17', 44000.00, 0.00, 0.00, 0.00, 'a_payer', NULL, NULL, '2026-11-16 09:17:10', '2026-11-16 09:17:10', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_jours\"],\"tarif_unitaire\":\"200.00\",\"quantites\":{\"nombre_jours\":220},\"formule\":\"nombre_jours * tarif_unitaire\",\"montant_calcule\":\"44000.00\"}', 'CTL-OBL-2026-00007'),
(8, 8, 9, 9, '2026-11-16', '2026-11-16', '2026-11-17', 1500.00, 0.00, 0.00, 0.00, 'a_payer', NULL, NULL, '2026-11-16 15:48:13', '2026-11-16 15:48:13', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_jours\"],\"tarif_unitaire\":\"500.00\",\"quantites\":{\"nombre_jours\":3},\"formule\":\"nombre_jours * tarif_unitaire\",\"montant_calcule\":\"1500.00\"}', 'CTL-OBL-2026-00008'),
(9, 7, 9, 10, '2026-01-01', '2026-12-31', '2027-01-10', 12000.00, 12000.00, 0.00, 0.00, 'payee', NULL, NULL, '2026-11-16 18:12:15', '2026-11-17 07:09:14', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_jours\"],\"tarif_unitaire\":\"1000.00\",\"quantites\":{\"nombre_jours\":\"12\"},\"formule\":\"nombre_jours * tarif_unitaire\",\"montant_calcule\":\"12000.00\"}', 'CTL-OBL-2026-00009'),
(11, 11, 7, 15, '2026-11-01', '2026-11-30', '2026-11-30', 3000.00, 500.00, 0.00, 0.00, 'partiellement_payee', NULL, NULL, '2026-11-16 18:55:26', '2026-11-16 19:27:42', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_nuitees\"],\"tarif_unitaire\":\"150.00\",\"quantites\":{\"nombre_nuitees\":\"20\"},\"formule\":\"nombre_nuitees * tarif_unitaire\",\"montant_calcule\":\"3000.00\"}', 'CTL-OBL-2026-00011'),
(12, 11, 8, 17, '2026-11-01', '2026-11-30', '2026-11-30', 18450.00, 0.00, 0.00, 0.00, 'a_payer', NULL, NULL, '2026-11-16 19:38:29', '2026-11-16 19:38:29', '{\"type_montant\":\"regle\",\"parametres_calcul\":[\"nombre_nuitees\"],\"tarif_unitaire\":\"150.00\",\"quantites\":{\"nombre_nuitees\":\"123\"},\"formule\":\"nombre_nuitees * tarif_unitaire\",\"montant_calcule\":\"18450.00\"}', 'CTL-OBL-2026-00012');

-- --------------------------------------------------------

--
-- Structure de la table `operation_reference_backups`
--

CREATE TABLE `operation_reference_backups` (
  `entity` varchar(32) NOT NULL,
  `record_id` bigint(20) UNSIGNED NOT NULL,
  `old_reference` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `operation_reference_backups`
--

INSERT INTO `operation_reference_backups` (`entity`, `record_id`, `old_reference`) VALUES
('taxes', 1, 'CLT-TAX-001'),
('taxes', 5, 'CLT-TAX-002'),
('taxes', 6, 'CLT-TAX-003'),
('taxes', 7, 'CLT-TAX-004'),
('taxes', 8, 'CLT-TAX-005'),
('taxes', 9, 'CLT-TAX-006'),
('taxes', 10, 'CLT-TAX-007'),
('transactions', 3, 'CLT-TXN-2026-00003');

-- --------------------------------------------------------

--
-- Structure de la table `paiements`
--

CREATE TABLE `paiements` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `obligation_id` bigint(20) UNSIGNED NOT NULL,
  `initiateur_id` bigint(20) UNSIGNED NOT NULL,
  `montant` decimal(12,2) NOT NULL,
  `moyen` varchar(20) NOT NULL DEFAULT 'mobile_money',
  `statut` varchar(255) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `motif_refus` text DEFAULT NULL,
  `virement_montant` decimal(12,2) DEFAULT NULL,
  `virement_reference` varchar(120) DEFAULT NULL,
  `virement_justificatif` varchar(255) DEFAULT NULL,
  `virement_effectue_at` timestamp NULL DEFAULT NULL,
  `virement_deadline_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `paiements`
--

INSERT INTO `paiements` (`id`, `obligation_id`, `initiateur_id`, `montant`, `moyen`, `statut`, `created_at`, `updated_at`, `motif_refus`, `virement_montant`, `virement_reference`, `virement_justificatif`, `virement_effectue_at`, `virement_deadline_at`) VALUES
(7, 6, 7, 6000.00, 'mobile_money', 'annule', '2026-11-16 09:23:54', '2026-11-16 09:24:13', NULL, NULL, NULL, NULL, NULL, NULL),
(9, 11, 7, 500.00, 'mobile_money', 'succes', '2026-11-16 19:27:35', '2026-11-16 19:27:42', NULL, NULL, NULL, NULL, NULL, NULL),
(10, 9, 5, 12000.00, 'especes', 'succes', '2026-11-17 06:26:10', '2026-11-17 07:09:14', NULL, 12000.00, 'Dbfuev', 'cash-transfers/ySKBcqSczNFj6yb9K4eEQeIASPM3zjv3kmrNI2uv.jpg', '2026-11-17 07:02:16', '2026-11-18 02:00:00');

-- --------------------------------------------------------

--
-- Structure de la table `password_reset_tokens`
--

CREATE TABLE `password_reset_tokens` (
  `email` varchar(255) NOT NULL,
  `token` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `periodicites`
--

CREATE TABLE `periodicites` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(50) NOT NULL,
  `libelle` varchar(100) NOT NULL,
  `frequence` enum('journaliere','hebdomadaire','mensuelle','trimestrielle','semestrielle','annuelle','ponctuelle','personnalisee') NOT NULL,
  `jour_echeance` tinyint(3) UNSIGNED DEFAULT NULL,
  `mois_echeance` tinyint(3) UNSIGNED DEFAULT NULL,
  `delai_echeance_jours` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `date_debut` date DEFAULT NULL,
  `date_fin` date DEFAULT NULL,
  `regles_echeance` text DEFAULT NULL,
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `periodicites`
--

INSERT INTO `periodicites` (`id`, `code`, `libelle`, `frequence`, `jour_echeance`, `mois_echeance`, `delai_echeance_jours`, `date_debut`, `date_fin`, `regles_echeance`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'journaliere', 'Journalière', 'journaliere', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(2, 'hebdomadaire', 'Hebdomadaire', 'hebdomadaire', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(3, 'mensuelle', 'Mensuelle', 'mensuelle', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(4, 'trimestrielle', 'Trimestrielle', 'trimestrielle', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(5, 'semestrielle', 'Semestrielle', 'semestrielle', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(6, 'PR-Annuelle', 'Annuelle', 'annuelle', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-15 02:25:52'),
(7, 'ponctuelle', 'Ponctuelle', 'ponctuelle', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02'),
(8, 'personnalisee', 'Personnalisée', 'personnalisee', NULL, NULL, 0, NULL, NULL, NULL, NULL, 1, '2026-11-13 06:09:02', '2026-11-13 06:09:02');

-- --------------------------------------------------------

--
-- Structure de la table `permissions`
--

CREATE TABLE `permissions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `permissions`
--

INSERT INTO `permissions` (`id`, `nom`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'exonerations.view', 'Consulter les demandes et écritures d’exonération', 1, '2026-11-13 05:01:15', '2026-11-13 05:01:50'),
(2, 'exonerations.request', 'Demander une exonération', 1, '2026-11-13 05:01:15', '2026-11-13 05:01:50'),
(3, 'exonerations.review', 'Approuver ou refuser une exonération', 1, '2026-11-13 05:01:15', '2026-11-13 05:01:50'),
(4, 'exonerations.post', 'Inscrire une exonération dans le livre de comptes', 1, '2026-11-13 05:01:15', '2026-11-13 05:01:50'),
(7, 'users.create', 'Créer un utilisateur', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(8, 'users.view', 'Consulter les utilisateurs', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(9, 'users.edit', 'Modifier un utilisateur', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(10, 'users.deactivate', 'Désactiver un utilisateur', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(11, 'roles.create', 'Créer un rôle', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(12, 'roles.view', 'Consulter les rôles', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(13, 'roles.edit', 'Modifier un rôle', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(14, 'roles.delete', 'Supprimer un rôle', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(15, 'roles.deactivate', 'Désactiver un rôle', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(16, 'permissions.view', 'Consulter les permissions', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(17, 'permissions.manage', 'Gérer les permissions', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(18, 'contribuables.create', 'Créer un contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(19, 'contribuables.view', 'Consulter les contribuables', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(20, 'contribuables.edit', 'Modifier un contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(21, 'contribuables.deactivate', 'Désactiver un contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(22, 'types_contribuables.create', 'Créer un type de contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(23, 'types_contribuables.view', 'Consulter les types de contribuables', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(24, 'types_contribuables.edit', 'Modifier un type de contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(25, 'types_contribuables.deactivate', 'Désactiver un type de contribuable', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(26, 'qr.generate', 'Générer un QR code', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(27, 'qr.view', 'Consulter un QR code', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(28, 'qr.verify', 'Scanner et vérifier un QR code', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(29, 'qr.deactivate', 'Désactiver un QR code', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(30, 'taxes.create', 'Créer une taxe', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(31, 'taxes.view', 'Consulter les taxes', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(32, 'taxes.edit', 'Modifier une taxe', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(33, 'taxes.activate', 'Activer une taxe', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(34, 'taxes.deactivate', 'Désactiver une taxe', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(35, 'periodicites.create', 'Créer une périodicité', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(36, 'periodicites.view', 'Consulter les périodicités', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(37, 'periodicites.edit', 'Modifier une périodicité', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(38, 'periodicites.activate', 'Activer une périodicité', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(39, 'periodicites.deactivate', 'Désactiver une périodicité', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(40, 'affectations.create', 'Créer une affectation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(41, 'affectations.view', 'Consulter les affectations', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(42, 'affectations.edit', 'Modifier une affectation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(43, 'affectations.activate', 'Activer une affectation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(44, 'affectations.deactivate', 'Désactiver une affectation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(45, 'obligations.generate', 'Générer une obligation fiscale', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(46, 'obligations.view', 'Consulter les obligations', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(47, 'obligations.cancel', 'Annuler une obligation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(48, 'obligations.control', 'Contrôler une obligation', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(49, 'paiements.view', 'Consulter les paiements', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(50, 'paiements.initiate', 'Initier un paiement', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(51, 'paiements.verify', 'Vérifier un paiement', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(52, 'transactions.supervise', 'Superviser les transactions', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(53, 'transactions.view', 'Consulter les transactions', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(54, 'transactions.verify', 'Vérifier une transaction', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(55, 'transactions.anomalies', 'Gérer les anomalies des transactions', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(56, 'recus.view', 'Consulter les reçus', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(57, 'recus.verify', 'Vérifier un reçu', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(58, 'recus.print', 'Imprimer un reçu', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(59, 'recus.download', 'Télécharger un reçu', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(60, 'agents.create', 'Créer un agent collecteur', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(61, 'agents.view', 'Consulter les agents', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(62, 'agents.edit', 'Modifier un agent', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(63, 'agents.assign_zone', 'Affecter un agent à une zone', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(64, 'agents.deactivate', 'Désactiver un agent', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(65, 'zones.create', 'Créer une zone', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(66, 'zones.view', 'Consulter les zones', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(67, 'zones.edit', 'Modifier une zone', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(68, 'zones.deactivate', 'Désactiver une zone', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(69, 'fokontany.create', 'Créer un fokontany', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(70, 'fokontany.view', 'Consulter les fokontany', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(71, 'fokontany.edit', 'Modifier un fokontany', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(72, 'fokontany.deactivate', 'Désactiver un fokontany', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(73, 'marches.create', 'Créer un marché', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(74, 'marches.view', 'Consulter les marchés', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(75, 'marches.edit', 'Modifier un marché', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(76, 'marches.deactivate', 'Désactiver un marché', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(77, 'emplacements.create', 'Créer un emplacement', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(78, 'emplacements.view', 'Consulter les emplacements', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(79, 'emplacements.edit', 'Modifier un emplacement', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(80, 'emplacements.deactivate', 'Désactiver un emplacement', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(81, 'controles.supervise', 'Superviser les contrôles', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(82, 'controles.view', 'Consulter les contrôles', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(83, 'controles.register', 'Enregistrer un contrôle terrain', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(84, 'controles.analyze', 'Analyser les contrôles', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(85, 'rapports.generate', 'Générer un rapport', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(86, 'rapports.view', 'Consulter les rapports', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(87, 'rapports.export', 'Exporter un rapport', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(88, 'audit.view', 'Consulter les journaux d’audit', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(89, 'audit.actions', 'Consulter les actions enregistrées', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(90, 'audit.modifications', 'Consulter les modifications enregistrées', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(91, 'notifications.view', 'Consulter les notifications', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(92, 'notifications.configure', 'Configurer les notifications', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(93, 'profile.view', 'Consulter son profil', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(94, 'profile.edit', 'Modifier son profil', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(95, 'offline.sync', 'Synchroniser les opérations hors ligne', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(96, 'history.view', 'Consulter son historique', 1, '2026-11-13 05:01:50', '2026-11-13 05:01:50'),
(97, 'collectes.view', 'Consulter les obligations à encaisser dans les zones affectées', 1, '2026-11-14 05:32:44', '2026-11-14 05:32:44'),
(98, 'collectes.register', 'Enregistrer un encaissement effectué sur le terrain', 1, '2026-11-14 05:32:44', '2026-11-14 05:32:44');

-- --------------------------------------------------------

--
-- Structure de la table `personal_access_tokens`
--

CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) UNSIGNED NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `personal_access_tokens`
--

INSERT INTO `personal_access_tokens` (`id`, `tokenable_type`, `tokenable_id`, `name`, `token`, `abilities`, `last_used_at`, `expires_at`, `created_at`, `updated_at`) VALUES
(11, 'App\\Models\\User', 7, 'mobile', '0cfb7868c1513d45da5d06d519852d29dd6ad6bdfa3456d855c51b6a0a216f8e', '[\"*\"]', '2026-11-17 04:47:43', NULL, '2026-11-17 04:19:44', '2026-11-17 04:47:43'),
(14, 'App\\Models\\User', 5, 'mobile', 'babdba15e02e70aa43e25f69a46ac1f682e40a12fef249bd43560624f1aa2994', '[\"*\"]', '2026-11-17 07:02:29', NULL, '2026-11-17 06:50:24', '2026-11-17 07:02:29'),
(16, 'App\\Models\\User', 5, 'mobile', '9d806f8180a1e9cf4cca9c8f8c45f6cc2dc82aa5aee9f6d04bf0df7eade8419f', '[\"*\"]', '2026-11-17 07:30:40', NULL, '2026-11-17 07:06:57', '2026-11-17 07:30:40'),
(17, 'App\\Models\\User', 9, 'mobile', '0c66a7c2bc98e120b95858cb323a6551340fa70268d2a0c11b861a0035cac07a', '[\"*\"]', '2026-11-17 09:45:06', NULL, '2026-11-17 07:10:59', '2026-11-17 09:45:06'),
(21, 'App\\Models\\User', 9, 'mobile', '9d647bdf680b3839b2b46b7482bfa171b1c083e93601bf97cb731ef1a321d7eb', '[\"*\"]', '2026-11-17 08:16:50', NULL, '2026-11-17 08:13:53', '2026-11-17 08:16:50'),
(23, 'App\\Models\\User', 5, 'mobile', '0a52dd305db6316d9d9e22dc68eb90e8d28ec9c6870221de4cf69944a86b08c9', '[\"*\"]', '2026-11-17 10:32:17', NULL, '2026-11-17 10:24:56', '2026-11-17 10:32:17');

-- --------------------------------------------------------

--
-- Structure de la table `qr_codes`
--

CREATE TABLE `qr_codes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `contribuable_id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `genere_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `desactive_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `qr_codes`
--

INSERT INTO `qr_codes` (`id`, `contribuable_id`, `code`, `is_active`, `genere_at`, `desactive_at`, `created_at`, `updated_at`) VALUES
(2, 3, 'HTK-QR-CPLYRW9XMAE8', 0, '2026-11-16 09:26:24', '2026-11-16 06:26:24', '2026-11-15 06:19:14', '2026-11-16 06:26:24'),
(3, 4, 'HTK-QR-PQWEOAMFKC11', 1, '2026-11-15 06:19:19', NULL, '2026-11-15 06:19:19', '2026-11-15 06:19:19'),
(9, 3, 'HTK-QR-S39WCZJCUTQM', 1, '2026-11-16 06:26:24', NULL, '2026-11-16 06:26:24', '2026-11-16 06:26:24'),
(10, 5, 'HTK-QR-WCRBHFV9WZG6', 1, '2026-11-16 16:34:15', NULL, '2026-11-16 16:34:15', '2026-11-16 16:34:15');

-- --------------------------------------------------------

--
-- Structure de la table `recus`
--

CREATE TABLE `recus` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `paiement_id` bigint(20) UNSIGNED NOT NULL,
  `numero_recu` varchar(255) NOT NULL,
  `montant` decimal(12,2) NOT NULL,
  `date_emission` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `statut` enum('valide','annule') NOT NULL DEFAULT 'valide',
  `motif_annulation` text DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `recus`
--

INSERT INTO `recus` (`id`, `paiement_id`, `numero_recu`, `montant`, `date_emission`, `statut`, `motif_annulation`, `created_at`, `updated_at`) VALUES
(6, 9, 'CTL-RCT-2026-00006', 500.00, '2026-11-16 19:27:42', 'valide', NULL, '2026-11-16 19:27:42', '2026-11-16 19:27:42'),
(7, 10, 'CTL-RCT-2026-00007', 12000.00, '2026-11-17 07:09:14', 'valide', NULL, '2026-11-17 07:09:14', '2026-11-17 07:09:14');

-- --------------------------------------------------------

--
-- Structure de la table `roles`
--

CREATE TABLE `roles` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `roles`
--

INSERT INTO `roles` (`id`, `nom`, `description`, `is_active`, `created_at`, `updated_at`) VALUES
(1, 'administrateur', 'Administrateur du système', 1, '2026-11-13 05:01:36', '2026-11-13 05:01:36'),
(2, 'responsable_financière', 'Responsable des opérations financières et fiscales', 1, '2026-11-13 05:01:36', '2026-11-13 05:01:36'),
(3, 'responsable_commune', 'Responsable de la gestion communale', 1, '2026-11-13 05:01:36', '2026-11-13 05:01:36'),
(4, 'agent_collecteur', 'Agent chargé de la collecte et du contrôle sur le terrain', 1, '2026-11-13 05:01:36', '2026-11-13 05:01:36'),
(5, 'contribuables', 'Utilisateur contribuables', 1, '2026-11-13 05:01:36', '2026-11-13 05:01:36');

-- --------------------------------------------------------

--
-- Structure de la table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `role_id` bigint(20) UNSIGNED NOT NULL,
  `permission_id` bigint(20) UNSIGNED NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `role_permissions`
--

INSERT INTO `role_permissions` (`id`, `role_id`, `permission_id`, `created_at`, `updated_at`) VALUES
(10, 1, 61, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(13, 1, 88, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(34, 1, 96, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(39, 1, 92, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(40, 1, 91, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(54, 1, 17, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(55, 1, 16, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(56, 1, 94, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(57, 1, 93, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(69, 1, 11, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(70, 1, 15, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(71, 1, 14, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(72, 1, 13, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(73, 1, 12, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(95, 2, 18, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(96, 2, 19, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(97, 2, 20, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(98, 2, 21, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(99, 2, 26, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(100, 2, 27, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(101, 2, 28, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(102, 2, 29, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(103, 2, 30, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(104, 2, 31, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(105, 2, 32, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(106, 2, 33, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(107, 2, 34, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(108, 2, 35, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(109, 2, 36, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(110, 2, 37, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(111, 2, 38, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(112, 2, 39, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(113, 2, 40, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(114, 2, 41, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(115, 2, 42, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(116, 2, 43, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(117, 2, 44, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(118, 2, 45, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(119, 2, 46, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(120, 2, 47, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(121, 2, 48, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(122, 2, 1, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(123, 2, 4, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(124, 2, 49, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(125, 2, 51, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(126, 2, 52, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(127, 2, 53, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(128, 2, 54, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(129, 2, 55, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(130, 2, 56, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(131, 2, 57, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(132, 2, 58, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(133, 2, 59, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(134, 2, 81, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(135, 2, 82, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(136, 2, 84, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(137, 2, 60, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(138, 2, 61, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(139, 2, 62, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(140, 2, 63, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(141, 2, 64, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(142, 2, 85, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(143, 2, 86, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(144, 2, 87, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(145, 2, 88, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(146, 2, 91, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(147, 2, 92, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(148, 2, 93, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(149, 2, 94, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(150, 3, 19, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(151, 3, 20, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(152, 3, 21, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(153, 3, 22, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(154, 3, 23, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(155, 3, 24, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(156, 3, 25, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(157, 3, 26, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(158, 3, 27, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(159, 3, 28, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(160, 3, 31, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(161, 3, 40, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(162, 3, 41, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(163, 3, 42, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(164, 3, 43, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(165, 3, 44, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(166, 3, 45, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(167, 3, 46, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(168, 3, 47, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(169, 3, 48, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(170, 3, 1, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(171, 3, 3, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(172, 3, 49, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(173, 3, 51, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(174, 3, 56, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(175, 3, 57, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(176, 3, 82, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(177, 3, 61, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(178, 3, 62, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(179, 3, 63, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(180, 3, 64, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(181, 3, 65, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(182, 3, 66, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(183, 3, 67, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(184, 3, 68, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(185, 3, 69, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(186, 3, 70, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(187, 3, 71, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(188, 3, 72, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(189, 3, 73, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(190, 3, 74, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(191, 3, 75, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(192, 3, 76, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(193, 3, 77, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(194, 3, 78, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(195, 3, 79, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(196, 3, 80, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(197, 3, 85, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(198, 3, 86, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(199, 3, 87, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(200, 3, 91, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(201, 3, 92, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(202, 3, 93, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(203, 3, 94, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(204, 4, 19, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(205, 4, 27, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(206, 4, 28, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(207, 4, 46, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(208, 4, 49, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(209, 4, 56, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(210, 4, 57, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(211, 4, 66, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(212, 4, 82, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(213, 4, 83, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(214, 4, 86, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(215, 4, 91, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(216, 4, 92, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(217, 4, 95, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(218, 4, 96, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(219, 4, 93, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(220, 4, 94, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(221, 5, 93, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(222, 5, 94, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(225, 5, 46, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(226, 5, 1, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(227, 5, 2, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(228, 5, 49, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(229, 5, 50, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(230, 5, 53, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(231, 5, 56, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(232, 5, 59, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(233, 5, 91, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(234, 5, 92, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(235, 5, 96, '2026-11-13 05:01:57', '2026-11-13 05:01:57'),
(236, 3, 18, NULL, NULL),
(237, 3, 96, NULL, NULL),
(238, 3, 38, NULL, NULL),
(239, 3, 39, NULL, NULL),
(240, 3, 35, NULL, NULL),
(241, 3, 37, NULL, NULL),
(242, 3, 36, NULL, NULL),
(243, 3, 33, NULL, NULL),
(244, 3, 34, NULL, NULL),
(245, 3, 30, NULL, NULL),
(246, 3, 32, NULL, NULL),
(247, 1, 19, NULL, NULL),
(248, 1, 7, NULL, NULL),
(249, 1, 9, NULL, NULL),
(250, 1, 8, NULL, NULL),
(251, 1, 10, NULL, NULL),
(252, 4, 98, '2026-11-14 05:32:44', '2026-11-14 05:32:44'),
(253, 4, 97, '2026-11-14 05:32:44', '2026-11-14 05:32:44'),
(254, 5, 27, NULL, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `sessions`
--

CREATE TABLE `sessions` (
  `id` varchar(255) NOT NULL,
  `user_id` bigint(20) UNSIGNED DEFAULT NULL,
  `ip_address` varchar(45) DEFAULT NULL,
  `user_agent` text DEFAULT NULL,
  `payload` longtext NOT NULL,
  `last_activity` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `sessions`
--

INSERT INTO `sessions` (`id`, `user_id`, `ip_address`, `user_agent`, `payload`, `last_activity`) VALUES
('1PVRDxRMAihxvagOojVcx8sKSihnsvbLoB3QHJF4', 7, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36', 'YTo1OntzOjY6Il90b2tlbiI7czo0MDoiTEd3bnI5dXRyYkNVM3VVVVZ0aDdIcFlQT2I0bVBhSU9tOE8wUThvWSI7czo2OiJfZmxhc2giO2E6Mjp7czozOiJvbGQiO2E6MDp7fXM6MzoibmV3IjthOjA6e319czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NjI6Imh0dHA6Ly9sb2NhbGhvc3Q6ODAwMC9hcGkvb2JsaWdhdGlvbnM/Y29udHJpYnVhYmxlX2lkPTcmcGFnZT0xIjtzOjU6InJvdXRlIjtOO31zOjUwOiJsb2dpbl93ZWJfNTliYTM2YWRkYzJiMmY5NDAxNTgwZjAxNGM3ZjU4ZWE0ZTMwOTg5ZCI7aTo3O3M6MTc6InBhc3N3b3JkX2hhc2hfd2ViIjtzOjY0OiI5YmY2NDc5NWM5M2RjYzhiNjllOGFjYWEwYmUzM2QzN2NlZDU5OTUyMzA0ZDU1ZDBhNTExYTQyMTFlMjhiYzE5Ijt9', 1794920348),
('jmKrZkxiXiAKRC9HNLiabYp0jlrDi1SzwjZQ8p3T', 7, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36', 'YTo1OntzOjY6Il90b2tlbiI7czo0MDoiMHZXQWpKV29Oc1VXV1hzbVZNY0RXcDJ1NFRFajN4QWVCam9Lb2lmMCI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NDE6Imh0dHA6Ly9sb2NhbGhvc3Q6ODAwMC9hcGkvbWUvY29udHJpYnVhYmxlIjtzOjU6InJvdXRlIjtOO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX1zOjUwOiJsb2dpbl93ZWJfNTliYTM2YWRkYzJiMmY5NDAxNTgwZjAxNGM3ZjU4ZWE0ZTMwOTg5ZCI7aTo3O3M6MTc6InBhc3N3b3JkX2hhc2hfd2ViIjtzOjY0OiI5YmY2NDc5NWM5M2RjYzhiNjllOGFjYWEwYmUzM2QzN2NlZDU5OTUyMzA0ZDU1ZDBhNTExYTQyMTFlMjhiYzE5Ijt9', 1795086225),
('mzb2IVAx9ZyZHyoXofwwWv6fBigai76OgaoxQiKu', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoiM1E4YW9MOEpGMTBwZzQ5SXh4V1dyUFpwam5QVU9yTnRFbks3a0kwMCI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NDE6Imh0dHA6Ly9sb2NhbGhvc3Q6ODAwMC9hcGkvbWUvY29udHJpYnVhYmxlIjtzOjU6InJvdXRlIjtOO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX19', 1795004093),
('vykBh7r1n7UhY5nvzYKeTsls5Snp54zNGOFVjxbq', 7, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36', 'YTo1OntzOjY6Il90b2tlbiI7czo0MDoiTTVWV2ZlNW9Qbjc0RTZlRUhFTkx2cmJYbnlGT1hocG1KdVlKQXNMQSI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NDE6Imh0dHA6Ly9sb2NhbGhvc3Q6ODAwMC9hcGkvbWUvY29udHJpYnVhYmxlIjtzOjU6InJvdXRlIjtOO31zOjY6Il9mbGFzaCI7YToyOntzOjM6Im9sZCI7YTowOnt9czozOiJuZXciO2E6MDp7fX1zOjUwOiJsb2dpbl93ZWJfNTliYTM2YWRkYzJiMmY5NDAxNTgwZjAxNGM3ZjU4ZWE0ZTMwOTg5ZCI7aTo3O3M6MTc6InBhc3N3b3JkX2hhc2hfd2ViIjtzOjY0OiI5YmY2NDc5NWM5M2RjYzhiNjllOGFjYWEwYmUzM2QzN2NlZDU5OTUyMzA0ZDU1ZDBhNTExYTQyMTFlMjhiYzE5Ijt9', 1795004249),
('xuSX3g8lOy4Jh0R41wUrzm909Gsl9aTyYJSohqKQ', NULL, '127.0.0.1', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Safari/537.36', 'YTozOntzOjY6Il90b2tlbiI7czo0MDoiZ3U1OXRkUGtYNzF0Y0oxR2VDNlA2akJReGR1Y3NXblVCYlFmVDB4YyI7czo5OiJfcHJldmlvdXMiO2E6Mjp7czozOiJ1cmwiO3M6NDY6Imh0dHA6Ly9sb2NhbGhvc3Q6ODAwMC9hcGkvbm90aWZpY2F0aW9ucz9wYWdlPTEiO3M6NToicm91dGUiO047fXM6NjoiX2ZsYXNoIjthOjI6e3M6Mzoib2xkIjthOjA6e31zOjM6Im5ldyI7YTowOnt9fX0=', 1795082098);

-- --------------------------------------------------------

--
-- Structure de la table `taxes`
--

CREATE TABLE `taxes` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `code` varchar(50) NOT NULL,
  `libelle` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `nature` enum('taxe','redevance') NOT NULL,
  `type_montant` enum('fixe','regle') NOT NULL,
  `montant_fixe` decimal(15,2) DEFAULT NULL,
  `regle_calcul` text DEFAULT NULL,
  `periodicite_id` bigint(20) UNSIGNED DEFAULT NULL,
  `date_debut` date DEFAULT NULL,
  `date_fin` date DEFAULT NULL,
  `delai_paiement_jours` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `penalite_type` enum('aucune','fixe','pourcentage') NOT NULL DEFAULT 'aucune',
  `penalite_valeur` decimal(15,2) NOT NULL DEFAULT 0.00,
  `categorie_contribuable` varchar(255) DEFAULT NULL,
  `zone` varchar(255) DEFAULT NULL,
  `marche` varchar(255) DEFAULT NULL,
  `secteur` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `base_calcul` varchar(50) DEFAULT NULL,
  `tarif_unitaire` decimal(15,2) DEFAULT NULL,
  `contribuables_type_id` bigint(20) UNSIGNED DEFAULT NULL,
  `zone_id` bigint(20) UNSIGNED DEFAULT NULL,
  `marche_id` bigint(20) UNSIGNED DEFAULT NULL,
  `fokontany_id` bigint(20) UNSIGNED DEFAULT NULL,
  `parametres_calcul` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`parametres_calcul`)),
  `n` int(10) UNSIGNED DEFAULT NULL,
  `partiel` tinyint(1) NOT NULL DEFAULT 0,
  `tranches` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`tranches`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `taxes`
--

INSERT INTO `taxes` (`id`, `code`, `libelle`, `description`, `nature`, `type_montant`, `montant_fixe`, `regle_calcul`, `periodicite_id`, `date_debut`, `date_fin`, `delai_paiement_jours`, `penalite_type`, `penalite_valeur`, `categorie_contribuable`, `zone`, `marche`, `secteur`, `is_active`, `created_at`, `updated_at`, `base_calcul`, `tarif_unitaire`, `contribuables_type_id`, `zone_id`, `marche_id`, `fokontany_id`, `parametres_calcul`, `n`, `partiel`, `tranches`) VALUES
(1, 'CTL-TAX-001', 'Impôt foncier sur les propriétés bâties (IFPB)', 'Imposition des maisons, bâtiments commerciaux et autres constructions imposables.', 'taxe', 'regle', NULL, 'prix_reference * tarif_unitaire / 100', 6, '2026-11-15', NULL, 30, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 04:02:56', '2026-11-15 04:46:54', NULL, 10.00, NULL, NULL, NULL, NULL, '[\"pourcentage\"]', NULL, 0, NULL),
(5, 'CTL-TAX-002', 'Impôt foncier sur les terrains (IFT)', 'Imposition des terrains non bâtis imposables situés dans la commune.', 'taxe', 'regle', NULL, 'tarif_par_tranche', 6, '2026-11-15', NULL, 30, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 05:47:15', '2026-11-15 05:47:15', 'surface', NULL, NULL, NULL, NULL, NULL, '[\"tranche\"]', NULL, 1, '[{\"minimum\":500,\"maximum\":null,\"montant\":1000}]'),
(6, 'CTL-TAX-003', 'Taxe sur les activités commerciales', 'Contribution liée à l’exercice d’une activité commerciale sur le territoire communal.', 'taxe', 'fixe', 1000.00, NULL, 6, '2026-11-15', NULL, 30, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 06:41:15', '2026-11-15 06:41:15', NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, 0, NULL),
(7, 'CTL-TAX-004', 'Taxe d’emplacement au marché', 'Paiement pour l’utilisation d’un emplacement dans un marché communal.', 'redevance', 'regle', NULL, 'nombre_jours * tarif_unitaire', 6, '2026-11-15', NULL, 10, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 06:49:19', '2026-11-15 06:49:19', 'nombre_jours', 1000.00, NULL, NULL, NULL, NULL, '[\"nombre_jours\"]', NULL, 1, NULL),
(8, 'CTL-TAX-005', 'Droit de vente au marché', 'Paiement lié à l’exercice d’une activité de vente sur un marché communal.', 'taxe', 'regle', NULL, 'nombre_jours * tarif_unitaire', 1, '2026-11-15', NULL, 1, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 06:51:17', '2026-11-15 06:51:17', 'nombre_jours', 500.00, NULL, NULL, NULL, NULL, '[\"nombre_jours\"]', NULL, 0, NULL),
(9, 'CTL-TAX-006', 'Redevance de stationnements', 'Paiement pour l\'utilisation d\'un espace de stationnement communal', 'redevance', 'regle', NULL, 'nombre_jours * tarif_unitaire', 1, '2026-11-15', NULL, 1, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 06:52:56', '2026-11-15 06:52:56', 'nombre_jours', 200.00, NULL, NULL, NULL, NULL, '[\"nombre_jours\"]', NULL, 0, NULL),
(10, 'CTL-TAX-007', 'Redevance d\'occupation de domaine public', 'Paiement pour l\'occupation d\'un espace public par un kiosque, une terrasse ou une installation commerciale', 'redevance', 'regle', NULL, 'surface * tarif_unitaire', 3, '2026-11-15', NULL, 0, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-15 06:54:40', '2026-11-15 06:54:40', 'surface', 10000.00, NULL, NULL, NULL, NULL, '[\"surface\"]', NULL, 1, NULL),
(11, 'CTL-TAX-008', 'jirama', 'electricité', 'redevance', 'regle', NULL, 'nombre_nuitees * tarif_unitaire', 3, '2026-11-16', NULL, 0, 'aucune', 0.00, NULL, NULL, NULL, NULL, 1, '2026-11-16 18:50:02', '2026-11-16 18:50:02', 'nombre_nuitees', 150.00, NULL, NULL, NULL, NULL, '[\"nombre_nuitees\"]', NULL, 1, NULL);

-- --------------------------------------------------------

--
-- Structure de la table `transactions`
--

CREATE TABLE `transactions` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `paiement_id` bigint(20) UNSIGNED NOT NULL,
  `reference_externe` varchar(255) NOT NULL,
  `statut` varchar(255) NOT NULL DEFAULT 'pending',
  `callback_recu_at` timestamp NULL DEFAULT NULL,
  `callback_payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`callback_payload`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `operateur` varchar(32) DEFAULT NULL,
  `numero_telephone` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `transactions`
--

INSERT INTO `transactions` (`id`, `paiement_id`, `reference_externe`, `statut`, `callback_recu_at`, `callback_payload`, `created_at`, `updated_at`, `operateur`, `numero_telephone`) VALUES
(3, 7, 'CTL-TXN-2026-00003', 'annule', NULL, '{\"action\":\"annulation\"}', '2026-11-16 09:23:54', '2026-11-16 09:24:13', 'airtel_money', '0336135654'),
(5, 9, 'CTL-TXN-2026-00005', 'succes', '2026-11-16 19:27:42', '{\"resultat\":\"succes\"}', '2026-11-16 19:27:35', '2026-11-16 19:27:42', 'mvola', '0346135654');

-- --------------------------------------------------------

--
-- Structure de la table `users`
--

CREATE TABLE `users` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `prenom` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `email_verified_at` timestamp NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` varchar(255) NOT NULL DEFAULT 'contribuables',
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `remember_token` varchar(100) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  `reference` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `users`
--

INSERT INTO `users` (`id`, `nom`, `prenom`, `email`, `email_verified_at`, `password`, `role`, `is_active`, `remember_token`, `created_at`, `updated_at`, `reference`) VALUES
(1, 'RAJEANBA', 'Louis Rakoto', 'admin@commune.mg', '2026-11-13 08:14:55', '$2y$12$FC348XEder4R4.T57HWLxuZiuh6LSIlS9fbr3R5OEWDg1F/MsQfdS', 'administrateur', 1, NULL, '2026-11-13 08:14:55', '2026-11-13 08:14:55', 'CTL-AD-00001'),
(2, 'RAKOTONANDRASANA', 'Jean', 'Jean-RC@commune.mg', NULL, '$2y$12$yIs9JhuY5Aftj79Ra3D.KOv2FwXmF0gYpd4cFy8HBz9nxD2Su27aW', 'responsable_commune', 1, NULL, '2026-11-13 05:56:46', '2026-11-13 05:56:46', 'CTL-RC-00001'),
(3, 'RAZANAKOLONA', 'Vololona', 'Vololona-RF@commune.mg', NULL, '$2y$12$9uoOa/txO7XkoqXnrR0ETeviJ1s0fZkwr.GwvfODY3D/LTzwtzkOW', 'responsable_financière', 1, NULL, '2026-11-13 05:57:41', '2026-11-13 05:57:41', 'CTL-RF-00001'),
(5, 'RAKOTO', 'jean', 'jean@commune.mg', NULL, '$2y$12$5eL1MZUOZ0eoFtJqe3/Ac.YFTC4KmHl2IDeRzNIxe4HBjp3VG6V5e', 'agent_collecteur', 1, NULL, '2026-11-14 05:11:46', '2026-11-14 09:47:37', 'CTL-AG-00001'),
(6, 'BENJA', 'Jack', 'jack@commune.mg', NULL, '$2y$12$cvNlq5ADg0C34MZ7yoREKOMfeSe3bdLEgxf35I8mKGHjFpjPF.tbm', 'responsable_commune', 1, NULL, '2026-11-14 07:43:06', '2026-11-16 14:19:15', 'CTL-RF-00002'),
(7, 'ANDRIAMANANA', 'Naivo Jean Paule', 'naivo@commune.mg', NULL, '$2y$12$gvfcEodM5NAzQd17qyiXI.qmf4zzXzm0Ep.gCBETOtyznvFmkmylW', 'contribuables', 1, NULL, '2026-11-14 07:46:41', '2026-11-17 04:30:12', NULL),
(8, 'RAZANAKOLONA', 'Zafy', 'Zafy-RC@commune.mg', NULL, '$2y$12$./WRdq8fTf8A9jcN2dUo0e8EXlHZbA8QonN0QEd9k45.3rnUtTQpO', 'contribuables', 1, NULL, '2026-11-15 06:09:16', '2026-11-15 06:09:16', NULL),
(9, 'TSARAZAZA', 'Natolotra Kezia', 'natolotrakezia-C@commune.mg', NULL, '$2y$12$xlNH2w73zLsFZsr6EtolUO6pMIRdUQlgAZUZ3KQgtdD29qX6zoUne', 'contribuables', 1, NULL, '2026-11-16 11:02:36', '2026-11-16 11:02:36', NULL),
(10, 'RAJOELIARINIRINA', 'Tolotra Fabien', 'tolotra-AG@commune.mg', NULL, '$2y$12$7NXKpO6DSNN85YZ9W1vgd.6evHyby/mw4P0MNrYpQ.9zjH3qt5BfO', 'agent_collecteur', 1, NULL, '2026-11-16 13:12:27', '2026-11-16 13:12:27', 'CTL-AG-00002');

-- --------------------------------------------------------

--
-- Structure de la table `user_notification_settings`
--

CREATE TABLE `user_notification_settings` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `user_id` bigint(20) UNSIGNED NOT NULL,
  `preferences` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`preferences`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Structure de la table `user_reference_sequences`
--

CREATE TABLE `user_reference_sequences` (
  `role` varchar(255) NOT NULL,
  `last_number` bigint(20) UNSIGNED NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `user_reference_sequences`
--

INSERT INTO `user_reference_sequences` (`role`, `last_number`) VALUES
('administrateur', 1),
('agent_collecteur', 2),
('responsable_commune', 1),
('responsable_financière', 2);

-- --------------------------------------------------------

--
-- Structure de la table `zones`
--

CREATE TABLE `zones` (
  `id` bigint(20) UNSIGNED NOT NULL,
  `nom` varchar(255) NOT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Déchargement des données de la table `zones`
--

INSERT INTO `zones` (`id`, `nom`, `created_at`, `updated_at`) VALUES
(1, 'Zone A', '2026-11-13 05:26:48', '2026-11-13 05:26:56');

--
-- Index pour les tables déchargées
--

--
-- Index pour la table `affectations`
--
ALTER TABLE `affectations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `affectations_contribuable_id_foreign` (`contribuable_id`),
  ADD KEY `affectations_taxe_id_contribuable_id_index` (`taxe_id`,`contribuable_id`),
  ADD KEY `affectations_is_active_index` (`is_active`),
  ADD KEY `affectations_periodicite_id_foreign` (`periodicite_id`),
  ADD KEY `affectations_contribuables_type_id_foreign` (`contribuables_type_id`),
  ADD KEY `affectations_zone_id_foreign` (`zone_id`),
  ADD KEY `affectations_marche_id_foreign` (`marche_id`),
  ADD KEY `affectations_fokontany_id_foreign` (`fokontany_id`);

--
-- Index pour la table `agents`
--
ALTER TABLE `agents`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `agents_user_id_unique` (`user_id`);

--
-- Index pour la table `agent_zones`
--
ALTER TABLE `agent_zones`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `agent_zones_agent_id_zone_id_unique` (`agent_id`,`zone_id`),
  ADD KEY `agent_zones_zone_id_foreign` (`zone_id`);

--
-- Index pour la table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `audit_logs_subject_type_subject_id_index` (`subject_type`,`subject_id`),
  ADD KEY `audit_logs_actor_id_created_at_index` (`actor_id`,`created_at`);

--
-- Index pour la table `cache`
--
ALTER TABLE `cache`
  ADD PRIMARY KEY (`key`);

--
-- Index pour la table `cache_locks`
--
ALTER TABLE `cache_locks`
  ADD PRIMARY KEY (`key`);

--
-- Index pour la table `communes`
--
ALTER TABLE `communes`
  ADD PRIMARY KEY (`id`);

--
-- Index pour la table `contribuables`
--
ALTER TABLE `contribuables`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `contribuables_reference_unique` (`reference`),
  ADD UNIQUE KEY `contribuables_user_id_unique` (`user_id`),
  ADD KEY `contribuables_fokontany_id_foreign` (`fokontany_id`),
  ADD KEY `contribuables_contribuables_type_id_foreign` (`contribuables_type_id`);

--
-- Index pour la table `contribuables_types`
--
ALTER TABLE `contribuables_types`
  ADD PRIMARY KEY (`id`),
  ADD KEY `contribuables_types_created_by_foreign` (`created_by`);

--
-- Index pour la table `contribuable_change_requests`
--
ALTER TABLE `contribuable_change_requests`
  ADD PRIMARY KEY (`id`),
  ADD KEY `contribuable_change_requests_user_id_foreign` (`user_id`),
  ADD KEY `contribuable_change_requests_reviewed_by_foreign` (`reviewed_by`),
  ADD KEY `contribuable_change_requests_status_created_at_index` (`status`,`created_at`);

--
-- Index pour la table `controles`
--
ALTER TABLE `controles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `controles_client_operation_id_unique` (`client_operation_id`),
  ADD KEY `controles_agent_id_effectue_at_index` (`agent_id`,`effectue_at`),
  ADD KEY `controles_contribuable_id_effectue_at_index` (`contribuable_id`,`effectue_at`),
  ADD KEY `controles_statut_index` (`statut`);

--
-- Index pour la table `ecritures_comptables`
--
ALTER TABLE `ecritures_comptables`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `ecritures_comptables_exoneration_id_unique` (`exoneration_id`),
  ADD KEY `ecritures_comptables_enregistre_par_foreign` (`enregistre_par`),
  ADD KEY `ecritures_comptables_obligation_id_date_ecriture_index` (`obligation_id`,`date_ecriture`),
  ADD KEY `ecritures_date_ecriture_id_index` (`date_ecriture`,`id`);

--
-- Index pour la table `emplacements`
--
ALTER TABLE `emplacements`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `emplacements_code_unique` (`code`),
  ADD KEY `emplacements_marche_id_foreign` (`marche_id`),
  ADD KEY `emplacements_zone_id_marche_id_index` (`zone_id`,`marche_id`);

--
-- Index pour la table `exonerations`
--
ALTER TABLE `exonerations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `exonerations_obligation_id_foreign` (`obligation_id`),
  ADD KEY `exonerations_approuve_par_foreign` (`approuve_par`),
  ADD KEY `exonerations_inscrit_par_foreign` (`inscrit_par`),
  ADD KEY `exonerations_statut_date_demande_index` (`statut`,`date_demande`),
  ADD KEY `exonerations_demande_par_statut_index` (`demande_par`,`statut`),
  ADD KEY `exonerations_date_demande_id_index` (`date_demande`,`id`);

--
-- Index pour la table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`);

--
-- Index pour la table `fokontany`
--
ALTER TABLE `fokontany`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `fokontany_nom_unique` (`nom`);

--
-- Index pour la table `jobs`
--
ALTER TABLE `jobs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `jobs_queue_index` (`queue`);

--
-- Index pour la table `job_batches`
--
ALTER TABLE `job_batches`
  ADD PRIMARY KEY (`id`);

--
-- Index pour la table `marches`
--
ALTER TABLE `marches`
  ADD PRIMARY KEY (`id`);

--
-- Index pour la table `migrations`
--
ALTER TABLE `migrations`
  ADD PRIMARY KEY (`id`);

--
-- Index pour la table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `notifications_notifiable_type_notifiable_id_index` (`notifiable_type`,`notifiable_id`);

--
-- Index pour la table `obligations`
--
ALTER TABLE `obligations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `obligations_taxpayer_period_unique` (`taxe_id`,`contribuable_id`,`periode_debut`,`periode_fin`),
  ADD UNIQUE KEY `obligations_reference_unique` (`reference`),
  ADD KEY `obligations_contribuable_id_foreign` (`contribuable_id`),
  ADD KEY `obligations_affectation_id_foreign` (`affectation_id`),
  ADD KEY `obligations_statut_index` (`statut`),
  ADD KEY `obligations_date_echeance_index` (`date_echeance`);

--
-- Index pour la table `operation_reference_backups`
--
ALTER TABLE `operation_reference_backups`
  ADD PRIMARY KEY (`entity`,`record_id`);

--
-- Index pour la table `paiements`
--
ALTER TABLE `paiements`
  ADD PRIMARY KEY (`id`),
  ADD KEY `paiements_statut_created_at_index` (`statut`,`created_at`),
  ADD KEY `paiements_initiateur_created_at_index` (`initiateur_id`,`created_at`),
  ADD KEY `paiements_obligation_statut_index` (`obligation_id`,`statut`),
  ADD KEY `paiements_cash_transfer_expiry_index` (`moyen`,`statut`,`virement_effectue_at`,`virement_deadline_at`);

--
-- Index pour la table `password_reset_tokens`
--
ALTER TABLE `password_reset_tokens`
  ADD PRIMARY KEY (`email`);

--
-- Index pour la table `periodicites`
--
ALTER TABLE `periodicites`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `periodicites_code_unique` (`code`);

--
-- Index pour la table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `permissions_nom_unique` (`nom`);

--
-- Index pour la table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  ADD KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  ADD KEY `personal_access_tokens_expires_at_index` (`expires_at`);

--
-- Index pour la table `qr_codes`
--
ALTER TABLE `qr_codes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `qr_codes_code_unique` (`code`),
  ADD KEY `qr_codes_contribuable_id_foreign` (`contribuable_id`);

--
-- Index pour la table `recus`
--
ALTER TABLE `recus`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `recus_paiement_id_unique` (`paiement_id`),
  ADD UNIQUE KEY `recus_numero_recu_unique` (`numero_recu`);

--
-- Index pour la table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `roles_nom_unique` (`nom`);

--
-- Index pour la table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `role_permissions_role_id_permission_id_unique` (`role_id`,`permission_id`),
  ADD KEY `role_permissions_permission_id_foreign` (`permission_id`);

--
-- Index pour la table `sessions`
--
ALTER TABLE `sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `sessions_user_id_index` (`user_id`),
  ADD KEY `sessions_last_activity_index` (`last_activity`);

--
-- Index pour la table `taxes`
--
ALTER TABLE `taxes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `taxes_code_unique` (`code`),
  ADD KEY `taxes_periodicite_id_foreign` (`periodicite_id`),
  ADD KEY `taxes_nature_index` (`nature`),
  ADD KEY `taxes_is_active_index` (`is_active`),
  ADD KEY `taxes_contribuables_type_id_foreign` (`contribuables_type_id`),
  ADD KEY `taxes_zone_id_foreign` (`zone_id`),
  ADD KEY `taxes_marche_id_foreign` (`marche_id`),
  ADD KEY `taxes_fokontany_id_foreign` (`fokontany_id`);

--
-- Index pour la table `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `transactions_reference_externe_unique` (`reference_externe`),
  ADD KEY `transactions_paiement_id_foreign` (`paiement_id`);

--
-- Index pour la table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `users_email_unique` (`email`),
  ADD UNIQUE KEY `users_reference_unique` (`reference`),
  ADD KEY `users_role_is_active_index` (`role`,`is_active`);

--
-- Index pour la table `user_notification_settings`
--
ALTER TABLE `user_notification_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_notification_settings_user_id_unique` (`user_id`);

--
-- Index pour la table `user_reference_sequences`
--
ALTER TABLE `user_reference_sequences`
  ADD PRIMARY KEY (`role`);

--
-- Index pour la table `zones`
--
ALTER TABLE `zones`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT pour les tables déchargées
--

--
-- AUTO_INCREMENT pour la table `affectations`
--
ALTER TABLE `affectations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=18;

--
-- AUTO_INCREMENT pour la table `agents`
--
ALTER TABLE `agents`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `agent_zones`
--
ALTER TABLE `agent_zones`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT pour la table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=22;

--
-- AUTO_INCREMENT pour la table `contribuables`
--
ALTER TABLE `contribuables`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT pour la table `contribuables_types`
--
ALTER TABLE `contribuables_types`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- AUTO_INCREMENT pour la table `contribuable_change_requests`
--
ALTER TABLE `contribuable_change_requests`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT pour la table `controles`
--
ALTER TABLE `controles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pour la table `ecritures_comptables`
--
ALTER TABLE `ecritures_comptables`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pour la table `emplacements`
--
ALTER TABLE `emplacements`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `exonerations`
--
ALTER TABLE `exonerations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT pour la table `failed_jobs`
--
ALTER TABLE `failed_jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `fokontany`
--
ALTER TABLE `fokontany`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT pour la table `jobs`
--
ALTER TABLE `jobs`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `marches`
--
ALTER TABLE `marches`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT pour la table `migrations`
--
ALTER TABLE `migrations`
  MODIFY `id` int(10) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=60;

--
-- AUTO_INCREMENT pour la table `obligations`
--
ALTER TABLE `obligations`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

--
-- AUTO_INCREMENT pour la table `paiements`
--
ALTER TABLE `paiements`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT pour la table `periodicites`
--
ALTER TABLE `periodicites`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT pour la table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=99;

--
-- AUTO_INCREMENT pour la table `personal_access_tokens`
--
ALTER TABLE `personal_access_tokens`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=24;

--
-- AUTO_INCREMENT pour la table `qr_codes`
--
ALTER TABLE `qr_codes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT pour la table `recus`
--
ALTER TABLE `recus`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT pour la table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT pour la table `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=255;

--
-- AUTO_INCREMENT pour la table `taxes`
--
ALTER TABLE `taxes`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT pour la table `transactions`
--
ALTER TABLE `transactions`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT pour la table `users`
--
ALTER TABLE `users`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT pour la table `user_notification_settings`
--
ALTER TABLE `user_notification_settings`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT pour la table `zones`
--
ALTER TABLE `zones`
  MODIFY `id` bigint(20) UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- Contraintes pour les tables déchargées
--

--
-- Contraintes pour la table `affectations`
--
ALTER TABLE `affectations`
  ADD CONSTRAINT `affectations_contribuable_id_foreign` FOREIGN KEY (`contribuable_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `affectations_contribuables_type_id_foreign` FOREIGN KEY (`contribuables_type_id`) REFERENCES `contribuables_types` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `affectations_fokontany_id_foreign` FOREIGN KEY (`fokontany_id`) REFERENCES `fokontany` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `affectations_marche_id_foreign` FOREIGN KEY (`marche_id`) REFERENCES `marches` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `affectations_periodicite_id_foreign` FOREIGN KEY (`periodicite_id`) REFERENCES `periodicites` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `affectations_taxe_id_foreign` FOREIGN KEY (`taxe_id`) REFERENCES `taxes` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `affectations_zone_id_foreign` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE SET NULL;

--
-- Contraintes pour la table `agents`
--
ALTER TABLE `agents`
  ADD CONSTRAINT `agents_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `agent_zones`
--
ALTER TABLE `agent_zones`
  ADD CONSTRAINT `agent_zones_agent_id_foreign` FOREIGN KEY (`agent_id`) REFERENCES `agents` (`id`),
  ADD CONSTRAINT `agent_zones_zone_id_foreign` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_actor_id_foreign` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Contraintes pour la table `contribuables`
--
ALTER TABLE `contribuables`
  ADD CONSTRAINT `contribuables_contribuables_type_id_foreign` FOREIGN KEY (`contribuables_type_id`) REFERENCES `contribuables_types` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `contribuables_fokontany_id_foreign` FOREIGN KEY (`fokontany_id`) REFERENCES `fokontany` (`id`),
  ADD CONSTRAINT `contribuables_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `contribuables_types`
--
ALTER TABLE `contribuables_types`
  ADD CONSTRAINT `contribuables_types_created_by_foreign` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Contraintes pour la table `contribuable_change_requests`
--
ALTER TABLE `contribuable_change_requests`
  ADD CONSTRAINT `contribuable_change_requests_reviewed_by_foreign` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `contribuable_change_requests_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `controles`
--
ALTER TABLE `controles`
  ADD CONSTRAINT `controles_agent_id_foreign` FOREIGN KEY (`agent_id`) REFERENCES `agents` (`id`),
  ADD CONSTRAINT `controles_contribuable_id_foreign` FOREIGN KEY (`contribuable_id`) REFERENCES `users` (`id`);

--
-- Contraintes pour la table `ecritures_comptables`
--
ALTER TABLE `ecritures_comptables`
  ADD CONSTRAINT `ecritures_comptables_enregistre_par_foreign` FOREIGN KEY (`enregistre_par`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `ecritures_comptables_exoneration_id_foreign` FOREIGN KEY (`exoneration_id`) REFERENCES `exonerations` (`id`),
  ADD CONSTRAINT `ecritures_comptables_obligation_id_foreign` FOREIGN KEY (`obligation_id`) REFERENCES `obligations` (`id`);

--
-- Contraintes pour la table `emplacements`
--
ALTER TABLE `emplacements`
  ADD CONSTRAINT `emplacements_marche_id_foreign` FOREIGN KEY (`marche_id`) REFERENCES `marches` (`id`),
  ADD CONSTRAINT `emplacements_zone_id_foreign` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`);

--
-- Contraintes pour la table `exonerations`
--
ALTER TABLE `exonerations`
  ADD CONSTRAINT `exonerations_approuve_par_foreign` FOREIGN KEY (`approuve_par`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `exonerations_demande_par_foreign` FOREIGN KEY (`demande_par`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `exonerations_inscrit_par_foreign` FOREIGN KEY (`inscrit_par`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `exonerations_obligation_id_foreign` FOREIGN KEY (`obligation_id`) REFERENCES `obligations` (`id`);

--
-- Contraintes pour la table `obligations`
--
ALTER TABLE `obligations`
  ADD CONSTRAINT `obligations_affectation_id_foreign` FOREIGN KEY (`affectation_id`) REFERENCES `affectations` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `obligations_contribuable_id_foreign` FOREIGN KEY (`contribuable_id`) REFERENCES `users` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `obligations_taxe_id_foreign` FOREIGN KEY (`taxe_id`) REFERENCES `taxes` (`id`) ON UPDATE CASCADE;

--
-- Contraintes pour la table `paiements`
--
ALTER TABLE `paiements`
  ADD CONSTRAINT `paiements_initiateur_id_foreign` FOREIGN KEY (`initiateur_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `paiements_obligation_id_foreign` FOREIGN KEY (`obligation_id`) REFERENCES `obligations` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `qr_codes`
--
ALTER TABLE `qr_codes`
  ADD CONSTRAINT `qr_codes_contribuable_id_foreign` FOREIGN KEY (`contribuable_id`) REFERENCES `contribuables` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `recus`
--
ALTER TABLE `recus`
  ADD CONSTRAINT `recus_paiement_id_foreign` FOREIGN KEY (`paiement_id`) REFERENCES `paiements` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_permission_id_foreign` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permissions_role_id_foreign` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `taxes`
--
ALTER TABLE `taxes`
  ADD CONSTRAINT `taxes_contribuables_type_id_foreign` FOREIGN KEY (`contribuables_type_id`) REFERENCES `contribuables_types` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `taxes_fokontany_id_foreign` FOREIGN KEY (`fokontany_id`) REFERENCES `fokontany` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `taxes_marche_id_foreign` FOREIGN KEY (`marche_id`) REFERENCES `marches` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `taxes_periodicite_id_foreign` FOREIGN KEY (`periodicite_id`) REFERENCES `periodicites` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `taxes_zone_id_foreign` FOREIGN KEY (`zone_id`) REFERENCES `zones` (`id`) ON DELETE SET NULL;

--
-- Contraintes pour la table `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_paiement_id_foreign` FOREIGN KEY (`paiement_id`) REFERENCES `paiements` (`id`) ON DELETE CASCADE;

--
-- Contraintes pour la table `user_notification_settings`
--
ALTER TABLE `user_notification_settings`
  ADD CONSTRAINT `user_notification_settings_user_id_foreign` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
