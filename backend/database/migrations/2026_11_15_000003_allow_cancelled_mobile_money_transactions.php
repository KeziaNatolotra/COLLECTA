<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('paiements', function (Blueprint $table): void {
            $table->string('statut')->default('pending')->change();
        });

        Schema::table('transactions', function (Blueprint $table): void {
            $table->string('statut')->default('pending')->change();
        });
    }

    public function down(): void
    {
        DB::table('paiements')->where('statut', 'annule')->update(['statut' => 'echec']);
        DB::table('transactions')->where('statut', 'annule')->update(['statut' => 'expire']);

        Schema::table('paiements', function (Blueprint $table): void {
            $table->enum('statut', ['pending', 'succes', 'echec'])->default('pending')->change();
        });

        Schema::table('transactions', function (Blueprint $table): void {
            $table->enum('statut', ['pending', 'succes', 'echec', 'expire'])->default('pending')->change();
        });
    }
};
