<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('taxes') && ! Schema::hasColumn('taxes', 'tranches')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->json('tranches')->nullable();
            });
        }

        if (! Schema::hasTable('affectations')) {
            return;
        }

        Schema::table('affectations', function (Blueprint $table): void {
            if (! Schema::hasColumn('affectations', 'quantite')) {
                $table->decimal('quantite', 15, 2)->nullable();
            }

            if (! Schema::hasColumn('affectations', 'nombre_nuitees')) {
                $table->unsignedInteger('nombre_nuitees')->nullable();
            }
        });
    }

    public function down(): void
    {
        if (Schema::hasTable('taxes') && Schema::hasColumn('taxes', 'tranches')) {
            if (DB::table('taxes')->whereNotNull('tranches')->exists()) {
                throw new RuntimeException(
                    'Cannot remove tax brackets while tax calculation rules use them.'
                );
            }

            Schema::table('taxes', function (Blueprint $table): void {
                $table->dropColumn('tranches');
            });
        }

        if (Schema::hasTable('affectations')) {
            foreach (['quantite', 'nombre_nuitees'] as $column) {
                if (
                    Schema::hasColumn('affectations', $column)
                    && DB::table('affectations')->whereNotNull($column)->exists()
                ) {
                    throw new RuntimeException(
                        'Cannot remove calculation values while affectations use them.'
                    );
                }
            }

            $columns = array_values(array_filter(
                ['quantite', 'nombre_nuitees'],
                fn (string $column): bool => Schema::hasColumn('affectations', $column)
            ));

            if ($columns !== []) {
                Schema::table('affectations', function (Blueprint $table) use ($columns): void {
                    $table->dropColumn($columns);
                });
            }
        }
    }
};
