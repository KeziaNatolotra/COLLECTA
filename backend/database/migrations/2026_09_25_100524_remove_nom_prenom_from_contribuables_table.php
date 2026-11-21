<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('contribuables', function (Blueprint $table) {
            $table->dropColumn([
                'nom',
                'prenom',
            ]);
        });
    }

    public function down(): void
    {
        Schema::table('contribuables', function (Blueprint $table) {
            $table->string('nom');
            $table->string('prenom')->nullable();
        });
    }
};