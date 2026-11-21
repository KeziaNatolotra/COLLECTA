<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('emplacements', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('libelle', 150);
            $table->string('type', 50)->default('emplacement');
            $table->text('description')->nullable();
            $table->foreignId('zone_id')->constrained()->restrictOnDelete();
            $table->foreignId('marche_id')->nullable()->constrained()->restrictOnDelete();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->index(['zone_id', 'marche_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('emplacements');
    }
};
