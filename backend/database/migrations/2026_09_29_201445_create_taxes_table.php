<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('taxes')) {
            return;
        }

        Schema::create('taxes', function (Blueprint $table) {
            $table->id();

            $table->string('code', 50)->unique();
            $table->string('libelle', 150);

            $table->text('description')->nullable();

            $table->enum('nature', [
                'taxe',
                'redevance',
            ]);

            $table->enum('type_montant', [
                'fixe',
                'regle',
            ]);

            $table->decimal('montant_fixe', 15, 2)->nullable();

            $table->text('regle_calcul')->nullable();

            $table->foreignId('periodicite_id')
                ->constrained('periodicites')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->date('date_debut');
            $table->date('date_fin')->nullable();

            $table->unsignedInteger('delai_paiement_jours')->default(0);

            $table->enum('penalite_type', [
                'aucune',
                'fixe',
                'pourcentage',
            ])->default('aucune');

            $table->decimal('penalite_valeur', 15, 2)->default(0);

            $table->string('categorie_contribuable')->nullable();
            $table->string('zone')->nullable();
            $table->string('marche')->nullable();
            $table->string('secteur')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->index('nature');
            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('taxes');
    }
};