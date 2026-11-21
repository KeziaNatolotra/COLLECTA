<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('taxes')) {
            return;
        }

        Schema::table('taxes', function (Blueprint $table): void {
            if (!Schema::hasColumn('taxes', 'contribuables_type_id')) {
                $table->foreignId('contribuables_type_id')
                    ->nullable()
                    ->constrained('contribuables_types')
                    ->nullOnDelete();
            }

            if (!Schema::hasColumn('taxes', 'zone_id')) {
                $table->foreignId('zone_id')
                    ->nullable()
                    ->constrained('zones')
                    ->nullOnDelete();
            }

            if (!Schema::hasColumn('taxes', 'marche_id')) {
                $table->foreignId('marche_id')
                    ->nullable()
                    ->constrained('marches')
                    ->nullOnDelete();
            }

            if (!Schema::hasColumn('taxes', 'fokontany_id')) {
                $table->foreignId('fokontany_id')
                    ->nullable()
                    ->constrained('fokontany')
                    ->nullOnDelete();
            }
        });

        $this->backfillReference('categorie_contribuable', 'contribuables_types', 'contribuables_type_id');
        $this->backfillReference('zone', 'zones', 'zone_id');
        $this->backfillReference('marche', 'marches', 'marche_id');
        $this->backfillReference('secteur', 'fokontany', 'fokontany_id');
    }

    public function down(): void
    {
        if (!Schema::hasTable('taxes')) {
            return;
        }

        Schema::table('taxes', function (Blueprint $table): void {
            $foreignKeys = [
                'contribuables_type_id' => 'taxes_contribuables_type_id_foreign',
                'zone_id' => 'taxes_zone_id_foreign',
                'marche_id' => 'taxes_marche_id_foreign',
                'fokontany_id' => 'taxes_fokontany_id_foreign',
            ];

            foreach ($foreignKeys as $column => $constraint) {
                if (Schema::hasColumn('taxes', $column)) {
                    $table->dropForeign($constraint);
                    $table->dropColumn($column);
                }
            }
        });
    }

    private function backfillReference(string $legacyColumn, string $referenceTable, string $foreignKey): void
    {
        if (!Schema::hasTable($referenceTable) || !Schema::hasColumn('taxes', $legacyColumn)) {
            return;
        }

        DB::table('taxes')
            ->whereNull($foreignKey)
            ->whereNotNull($legacyColumn)
            ->orderBy('id')
            ->chunkById(100, function ($taxes) use ($legacyColumn, $referenceTable, $foreignKey): void {
                foreach ($taxes as $taxe) {
                    $referenceId = DB::table($referenceTable)
                        ->whereRaw('LOWER(nom) = LOWER(?)', [$taxe->{$legacyColumn}])
                        ->value('id');

                    if ($referenceId !== null) {
                        DB::table('taxes')
                            ->where('id', $taxe->id)
                            ->update([$foreignKey => $referenceId]);
                    }
                }
            });
    }
};
