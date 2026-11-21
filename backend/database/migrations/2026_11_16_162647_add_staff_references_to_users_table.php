<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $rolePrefixes = [
            'administrateur' => 'AD',
            'responsable_financière' => 'RF',
            'responsable_commune' => 'RC',
            'agent_collecteur' => 'AG',
        ];

        Schema::table('users', function (Blueprint $table) {
            $table->string('reference')->nullable()->unique();
        });

        Schema::create('user_reference_sequences', function (Blueprint $table): void {
            $table->string('role')->primary();
            $table->unsignedBigInteger('last_number')->default(0);
        });

        foreach ($rolePrefixes as $role => $prefix) {
            $lastNumber = 0;
            $userIds = DB::table('users')
                ->where('role', $role)
                ->orderBy('id')
                ->pluck('id');

            foreach ($userIds as $userId) {
                $lastNumber++;

                DB::table('users')
                    ->where('id', $userId)
                    ->update([
                        'reference' => $prefix.'-C-'.str_pad(
                            (string) $lastNumber,
                            2,
                            '0',
                            STR_PAD_LEFT
                        ),
                    ]);
            }

            DB::table('user_reference_sequences')->insert([
                'role' => $role,
                'last_number' => $lastNumber,
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('user_reference_sequences');

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique('users_reference_unique');
            $table->dropColumn('reference');
        });
    }
};
