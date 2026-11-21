<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('obligations')) {
            $indexes = collect(Schema::getIndexes('obligations'));
            $uniqueColumns = ['taxe_id', 'contribuable_id', 'periode_debut', 'periode_fin'];
            $hasUniqueConstraint = $indexes->contains(
                fn (array $index): bool => $index['unique'] && $index['columns'] === $uniqueColumns
            );

            if (!$hasUniqueConstraint) {
                $hasDuplicateObligations = \Illuminate\Support\Facades\DB::table('obligations')
                    ->select($uniqueColumns)
                    ->groupBy($uniqueColumns)
                    ->havingRaw('COUNT(*) > 1')
                    ->exists();

                if ($hasDuplicateObligations) {
                    throw new \RuntimeException(
                        'Cannot add the obligation uniqueness constraint while duplicate periods exist.'
                    );
                }

                Schema::table('obligations', function (Blueprint $table): void {
                    $table->unique(
                        ['taxe_id', 'contribuable_id', 'periode_debut', 'periode_fin'],
                        'obligations_taxpayer_period_unique'
                    );
                });
            }

            if (!$indexes->contains(fn (array $index): bool => $index['columns'] === ['statut'])) {
                Schema::table('obligations', function (Blueprint $table): void {
                    $table->index('statut');
                });
            }

            if (!$indexes->contains(fn (array $index): bool => $index['columns'] === ['date_echeance'])) {
                Schema::table('obligations', function (Blueprint $table): void {
                    $table->index('date_echeance');
                });
            }

            return;
        }

        Schema::create('obligations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('taxe_id')
                ->constrained('taxes')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->foreignId('contribuable_id')
                ->constrained('users')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->foreignId('affectation_id')
                ->nullable()
                ->constrained('affectations')
                ->nullOnDelete()
                ->cascadeOnUpdate();

            $table->date('periode_debut');
            $table->date('periode_fin');

            $table->date('date_echeance');

            $table->decimal('montant_du', 15, 2);
            $table->decimal('montant_paye', 15, 2)->default(0);
            $table->decimal('penalite', 15, 2)->default(0);

            $table->enum('statut', [
                'a_payer',
                'partiellement_payee',
                'payee',
                'annulee',
                'en_retard',
            ])->default('a_payer');

            $table->text('observations')->nullable();
            $table->text('motif_annulation')->nullable();

            $table->timestamps();

            $table->unique([
                'taxe_id',
                'contribuable_id',
                'periode_debut',
                'periode_fin',
            ], 'obligations_taxpayer_period_unique');

            $table->index('statut');
            $table->index('date_echeance');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('obligations');
    }
};