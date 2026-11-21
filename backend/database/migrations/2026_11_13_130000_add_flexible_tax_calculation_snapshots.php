<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('taxes') && ! Schema::hasColumn('taxes', 'parametres_calcul')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->json('parametres_calcul')->nullable();
            });
        }

        if (Schema::hasTable('obligations') && ! Schema::hasColumn('obligations', 'configuration_calcul')) {
            Schema::table('obligations', function (Blueprint $table): void {
                $table->json('configuration_calcul')->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('obligations') && Schema::hasColumn('obligations', 'configuration_calcul')) {
            Schema::table('obligations', function (Blueprint $table): void {
                $table->dropColumn('configuration_calcul');
            });
        }

        if (Schema::hasTable('taxes') && Schema::hasColumn('taxes', 'parametres_calcul')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->dropColumn('parametres_calcul');
            });
        }
    }
};
