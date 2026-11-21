<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('affectations') && ! Schema::hasColumn('affectations', 'prix_reference')) {
            Schema::table('affectations', function (Blueprint $table): void {
                $table->decimal('prix_reference', 15, 2)->nullable();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('affectations') && Schema::hasColumn('affectations', 'prix_reference')) {
            if (DB::table('affectations')->whereNotNull('prix_reference')->exists()) {
                throw new RuntimeException(
                    'Cannot remove reference prices while percentage tax assignments use them.'
                );
            }

            Schema::table('affectations', function (Blueprint $table): void {
                $table->dropColumn('prix_reference');
            });
        }
    }
};
