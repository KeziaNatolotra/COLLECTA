<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('affectations')) {
            return;
        }

        Schema::table('affectations', function (Blueprint $table): void {
            if (! Schema::hasColumn('affectations', 'surface')) {
                $table->decimal('surface', 12, 2)->nullable();
            }

            if (! Schema::hasColumn('affectations', 'nombre_unites')) {
                $table->unsignedInteger('nombre_unites')->nullable();
            }
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('affectations')) {
            return;
        }

        Schema::table('affectations', function (Blueprint $table): void {
            $columns = array_values(array_filter(
                ['surface', 'nombre_unites'],
                fn (string $column): bool => Schema::hasColumn('affectations', $column)
            ));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
