<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('affectations')) {
            return;
        }

        Schema::create('affectations', function (Blueprint $table) {
            $table->id();

            $table->foreignId('taxe_id')
                ->constrained('taxes')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->foreignId('contribuable_id')
                ->constrained('users')
                ->restrictOnDelete()
                ->cascadeOnUpdate();

            $table->string('categorie_contribuable')->nullable();

            $table->string('zone')->nullable();
            $table->string('marche')->nullable();
            $table->string('secteur')->nullable();

            $table->date('date_debut');
            $table->date('date_fin')->nullable();

            $table->boolean('is_active')->default(true);

            $table->text('observations')->nullable();

            $table->timestamps();

            $table->index([
                'taxe_id',
                'contribuable_id',
            ]);

            $table->index('is_active');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('affectations');
    }
};