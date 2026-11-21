<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('transactions', function (Blueprint $table): void {
            if (!Schema::hasColumn('transactions', 'operateur')) {
                $table->string('operateur', 32)->nullable();
            }

            if (!Schema::hasColumn('transactions', 'numero_telephone')) {
                $table->string('numero_telephone', 20)->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('transactions', function (Blueprint $table): void {
            $columns = [];

            if (Schema::hasColumn('transactions', 'operateur')) {
                $columns[] = 'operateur';
            }

            if (Schema::hasColumn('transactions', 'numero_telephone')) {
                $columns[] = 'numero_telephone';
            }

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
