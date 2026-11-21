<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('periodicites')) {
            return;
        }

        Schema::create('periodicites', function (Blueprint $table) {
            $table->id();

            $table->string('code', 50)->unique();
            $table->string('libelle', 100);

            $table->enum('frequence', [
                'journaliere',
                'hebdomadaire',
                'mensuelle',
                'trimestrielle',
                'semestrielle',
                'annuelle',
                'ponctuelle',
                'personnalisee',
            ]);

            $table->unsignedTinyInteger('jour_echeance')->nullable();
            $table->unsignedTinyInteger('mois_echeance')->nullable();

            $table->unsignedInteger('delai_echeance_jours')->default(0);

            $table->date('date_debut')->nullable();
            $table->date('date_fin')->nullable();

            $table->text('regles_echeance')->nullable();
            $table->text('description')->nullable();

            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('periodicites');
    }
};