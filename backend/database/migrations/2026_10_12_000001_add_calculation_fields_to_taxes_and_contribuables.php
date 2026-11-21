<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('taxes')) {
            Schema::table('taxes', function (Blueprint $table): void {
                if (!Schema::hasColumn('taxes', 'base_calcul')) {
                    $table->string('base_calcul', 50)->nullable();
                }

                if (!Schema::hasColumn('taxes', 'tarif_unitaire')) {
                    $table->decimal('tarif_unitaire', 15, 2)->nullable();
                }
            });
        }

        if (Schema::hasTable('contribuables')) {
            Schema::table('contribuables', function (Blueprint $table): void {
                if (!Schema::hasColumn('contribuables', 'surface')) {
                    $table->decimal('surface', 12, 2)->nullable();
                }

                if (!Schema::hasColumn('contribuables', 'nombre_unites')) {
                    $table->unsignedInteger('nombre_unites')->nullable();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('taxes')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $columns = array_values(array_filter(
                    ['base_calcul', 'tarif_unitaire'],
                    fn (string $column): bool => Schema::hasColumn('taxes', $column)
                ));

                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        }

        if (Schema::hasTable('contribuables')) {
            Schema::table('contribuables', function (Blueprint $table): void {
                $columns = array_values(array_filter(
                    ['surface', 'nombre_unites'],
                    fn (string $column): bool => Schema::hasColumn('contribuables', $column)
                ));

                if ($columns !== []) {
                    $table->dropColumn($columns);
                }
            });
        }
    }
};
