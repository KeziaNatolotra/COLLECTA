<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const INDEXES = [
        'paiements' => [
            'paiements_statut_created_at_index' => ['statut', 'created_at'],
            'paiements_initiateur_created_at_index' => ['initiateur_id', 'created_at'],
            'paiements_obligation_statut_index' => ['obligation_id', 'statut'],
        ],
        'users' => [
            'users_role_is_active_index' => ['role', 'is_active'],
        ],
        'exonerations' => [
            'exonerations_date_demande_id_index' => ['date_demande', 'id'],
        ],
        'ecritures_comptables' => [
            'ecritures_date_ecriture_id_index' => ['date_ecriture', 'id'],
        ],
    ];

    public function up(): void
    {
        foreach (self::INDEXES as $tableName => $indexes) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            $existingIndexes = collect(Schema::getIndexes($tableName));

            foreach ($indexes as $indexName => $columns) {
                if ($existingIndexes->contains(
                    fn (array $index): bool => $index['columns'] === $columns
                )) {
                    continue;
                }

                Schema::table($tableName, function (Blueprint $table) use ($columns, $indexName): void {
                    $table->index($columns, $indexName);
                });
            }
        }
    }

    public function down(): void
    {
        foreach (self::INDEXES as $tableName => $indexes) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            $existingIndexes = collect(Schema::getIndexes($tableName));

            foreach (array_keys($indexes) as $indexName) {
                if (! $existingIndexes->contains(
                    fn (array $index): bool => $index['name'] === $indexName
                )) {
                    continue;
                }

                Schema::table($tableName, function (Blueprint $table) use ($indexName): void {
                    $table->dropIndex($indexName);
                });
            }
        }
    }
};
