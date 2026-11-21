<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const CALCULATION_BASES = [
        'surface',
        'nombre_unites',
        'jour_stand',
    ];

    public function up(): void
    {
        if (Schema::hasTable('taxes') && Schema::hasColumn('taxes', 'base_calcul')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->enum('base_calcul', self::CALCULATION_BASES)
                    ->nullable()
                    ->change();
            });
        }

        if (Schema::hasTable('affectations') && !Schema::hasColumn('affectations', 'nombre_jours')) {
            Schema::table('affectations', function (Blueprint $table): void {
                $table->unsignedInteger('nombre_jours')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('affectations') && Schema::hasColumn('affectations', 'nombre_jours')) {
            Schema::table('affectations', function (Blueprint $table): void {
                $table->dropColumn('nombre_jours');
            });
        }

        if (Schema::hasTable('taxes') && Schema::hasColumn('taxes', 'base_calcul')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->string('base_calcul', 50)->nullable()->change();
            });
        }
    }
};
