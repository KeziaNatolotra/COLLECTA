<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('contribuables') || !Schema::hasColumn('contribuables', 'contribuables_type_id')) {
            return;
        }

        $foreignKeyExists = collect(Schema::getForeignKeys('contribuables'))
            ->contains(fn (array $foreignKey): bool => $foreignKey['columns'] === ['contribuables_type_id']
                && $foreignKey['foreign_table'] === 'contribuables_types'
                && $foreignKey['foreign_columns'] === ['id']);

        if ($foreignKeyExists) {
            return;
        }

        Schema::table('contribuables', function (Blueprint $table) {
            $table->foreign('contribuables_type_id')
                ->references('id')
                ->on('contribuables_types')
                ->restrictOnDelete()
                ->cascadeOnUpdate();
        });
    }

    public function down(): void
    {
        if (!Schema::hasTable('contribuables')) {
            return;
        }

        $foreignKeyExists = collect(Schema::getForeignKeys('contribuables'))
            ->contains(fn (array $foreignKey): bool => $foreignKey['columns'] === ['contribuables_type_id']
                && $foreignKey['foreign_table'] === 'contribuables_types'
                && $foreignKey['foreign_columns'] === ['id']);

        if (!$foreignKeyExists) {
            return;
        }

        Schema::table('contribuables', function (Blueprint $table) {
            $table->dropForeign(['contribuables_type_id']);
        });
    }
};