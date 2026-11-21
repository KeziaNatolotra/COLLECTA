<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('taxes')) {
            Schema::table('taxes', function (Blueprint $table): void {
                $table->foreignId('periodicite_id')->nullable()->change();
                $table->date('date_debut')->nullable()->change();
            });
        }

        if (! Schema::hasTable('affectations')) {
            return;
        }

        Schema::table('affectations', function (Blueprint $table): void {
            $table->foreignId('contribuable_id')
                ->nullable()
                ->change();
            $table->foreignId('periodicite_id')
                ->nullable()
                ->constrained('periodicites')
                ->nullOnDelete();
            $table->unsignedInteger('delai_paiement_jours')->default(0);
            $table->foreignId('contribuables_type_id')
                ->nullable()
                ->constrained('contribuables_types')
                ->nullOnDelete();
            $table->foreignId('zone_id')
                ->nullable()
                ->constrained('zones')
                ->nullOnDelete();
            $table->foreignId('marche_id')
                ->nullable()
                ->constrained('marches')
                ->nullOnDelete();
            $table->foreignId('fokontany_id')
                ->nullable()
                ->constrained('fokontany')
                ->nullOnDelete();
        });

        DB::table('affectations')
            ->whereNull('periodicite_id')
            ->whereNotNull('taxe_id')
            ->orderBy('id')
            ->chunkById(100, function ($affectations): void {
                foreach ($affectations as $affectation) {
                    $taxe = DB::table('taxes')
                        ->where('id', $affectation->taxe_id)
                        ->first([
                            'periodicite_id',
                            'delai_paiement_jours',
                            'contribuables_type_id',
                            'zone_id',
                            'marche_id',
                            'fokontany_id',
                            'date_debut',
                            'date_fin',
                        ]);

                    if (! $taxe) {
                        continue;
                    }

                    DB::table('affectations')
                        ->where('id', $affectation->id)
                        ->update([
                            'periodicite_id' => $taxe->periodicite_id,
                            'delai_paiement_jours' => $taxe->delai_paiement_jours ?? 0,
                            'contribuables_type_id' => $taxe->contribuables_type_id,
                            'zone_id' => $taxe->zone_id,
                            'marche_id' => $taxe->marche_id,
                            'fokontany_id' => $taxe->fokontany_id,
                            'date_debut' => $affectation->date_debut ?: $taxe->date_debut,
                            'date_fin' => $affectation->date_fin ?: $taxe->date_fin,
                        ]);
                }
            });
    }

    public function down(): void
    {
        if (Schema::hasTable('affectations')) {
            if (DB::table('affectations')->whereNull('contribuable_id')->exists()) {
                throw new RuntimeException(
                    'Cannot roll back grouped affectations while they have no individual contributor.'
                );
            }

            Schema::table('affectations', function (Blueprint $table): void {
                $table->dropConstrainedForeignId('periodicite_id');
                $table->dropConstrainedForeignId('contribuables_type_id');
                $table->dropConstrainedForeignId('zone_id');
                $table->dropConstrainedForeignId('marche_id');
                $table->dropConstrainedForeignId('fokontany_id');
                $table->dropColumn('delai_paiement_jours');
                $table->foreignId('contribuable_id')->nullable(false)->change();
            });
        }

        if (Schema::hasTable('taxes')) {
            if (DB::table('taxes')->whereNull('periodicite_id')->orWhereNull('date_debut')->exists()) {
                throw new RuntimeException(
                    'Cannot restore required tax configuration while taxes have no periodicity or start date.'
                );
            }

            Schema::table('taxes', function (Blueprint $table): void {
                $table->foreignId('periodicite_id')->nullable(false)->change();
                $table->date('date_debut')->nullable(false)->change();
            });
        }
    }
};
