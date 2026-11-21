<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('paiements')) {
            throw new RuntimeException('The paiements table must exist before adding its obligation foreign key.');
        }

        if (!Schema::hasTable('obligations')) {
            throw new RuntimeException('The obligations table must exist before adding its foreign key to paiements.');
        }

        $foreignKeys = collect(Schema::getForeignKeys('paiements'));
        $obligationForeignKey = $foreignKeys->first(
            fn (array $foreignKey): bool => $foreignKey['columns'] === ['obligation_id']
        );

        if ($obligationForeignKey !== null) {
            if ($obligationForeignKey['foreign_table'] !== 'obligations'
                || $obligationForeignKey['foreign_columns'] !== ['id']) {
                throw new RuntimeException('paiements.obligation_id already references an unexpected table or column.');
            }

            return;
        }

        Schema::table('paiements', function (Blueprint $table): void {
            $table->foreign('obligation_id', 'paiements_obligation_id_foreign')
                ->references('id')
                ->on('obligations')
                ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        $obligationForeignKey = collect(Schema::getForeignKeys('paiements'))
            ->first(fn (array $foreignKey): bool => $foreignKey['columns'] === ['obligation_id']);

        if ($obligationForeignKey !== null) {
            Schema::table('paiements', function (Blueprint $table) use ($obligationForeignKey): void {
                $table->dropForeign($obligationForeignKey['name']);
            });
        }
    }
};
