<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('taxes') || ! Schema::hasColumn('taxes', 'base_calcul')) {
            return;
        }

        Schema::table('taxes', function (Blueprint $table): void {
            $table->string('base_calcul', 50)->nullable()->change();
        });
    }

    public function down(): void
    {
        if (! Schema::hasTable('taxes') || ! Schema::hasColumn('taxes', 'base_calcul')) {
            return;
        }

        $allowedValues = ['surface', 'nombre_unites', 'jour_stand'];
        $unsupportedValuesExist = DB::table('taxes')
            ->whereNotNull('base_calcul')
            ->whereNotIn('base_calcul', $allowedValues)
            ->exists();

        if ($unsupportedValuesExist) {
            throw new RuntimeException(
                'Cannot restore the base_calcul enum while taxes use other calculation values.'
            );
        }

        Schema::table('taxes', function (Blueprint $table) use ($allowedValues): void {
            $table->enum('base_calcul', $allowedValues)->nullable()->change();
        });
    }
};
