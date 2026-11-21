<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('controles')) {
            return;
        }

        Schema::create('controles', function (Blueprint $table) {
            $table->id();
            $table->uuid('client_operation_id')->unique();
            $table->foreignId('agent_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('contribuable_id')->constrained('users')->restrictOnDelete();
            $table->string('qr_code', 80);
            $table->string('statut', 30);
            $table->text('observation')->nullable();
            $table->decimal('latitude', 10, 7)->nullable();
            $table->decimal('longitude', 10, 7)->nullable();
            $table->timestamp('effectue_at');
            $table->timestamp('synchronise_at')->nullable();
            $table->timestamps();
            $table->index(['agent_id', 'effectue_at']);
            $table->index(['contribuable_id', 'effectue_at']);
            $table->index('statut');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('controles');
    }
};
