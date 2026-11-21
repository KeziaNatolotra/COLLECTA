<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('taxes', function (Blueprint $table): void {
            if (! Schema::hasColumn('taxes', 'n')) {
                $table->unsignedInteger('n')->nullable();
            }

            if (! Schema::hasColumn('taxes', 'partiel')) {
                $table->boolean('partiel')->default(false);
            }
        });
    }

    public function down(): void
    {
        Schema::table('taxes', function (Blueprint $table): void {
            $columns = array_values(array_filter(
                ['n', 'partiel'],
                fn (string $column): bool => Schema::hasColumn('taxes', $column)
            ));

            if ($columns !== []) {
                $table->dropColumn($columns);
            }
        });
    }
};
