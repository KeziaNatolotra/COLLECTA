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
        Schema::create('agents', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->timestamps();
        });

        DB::table('users')
            ->where('role', 'agent_collecteur')
            ->orderBy('id')
            ->chunkById(100, function ($users): void {
                $now = now();
                DB::table('agents')->insert(
                    $users->map(fn ($user) => [
                        'user_id' => $user->id,
                        'created_at' => $now,
                        'updated_at' => $now,
                    ])->all()
                );
            });

        $agentIdsByUserId = DB::table('agents')
            ->pluck('id', 'user_id')
            ->all();

        foreach (['agent_zones', 'controles'] as $tableName) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            $missingUserIds = DB::table($tableName)
                ->distinct()
                ->pluck('agent_id')
                ->reject(fn ($userId) => array_key_exists($userId, $agentIdsByUserId));

            if ($missingUserIds->isNotEmpty()) {
                throw new \RuntimeException(
                    "Des références dans {$tableName} ne correspondent pas à un utilisateur agent collecteur."
                );
            }
        }

        foreach (['agent_zones', 'controles'] as $tableName) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropForeign(['agent_id']);
            });

            DB::table($tableName)
                ->select(['id', 'agent_id'])
                ->orderBy('id')
                ->chunkById(100, function ($rows) use ($tableName, $agentIdsByUserId): void {
                    foreach ($rows as $row) {
                        $agentId = $agentIdsByUserId[$row->agent_id];

                        DB::table($tableName)
                            ->where('id', $row->id)
                            ->update(['agent_id' => $agentId]);
                    }
                });

            Schema::table($tableName, function (Blueprint $table): void {
                $table->foreign('agent_id')
                    ->references('id')
                    ->on('agents')
                    ->restrictOnDelete();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasTable('agents')) {
            return;
        }

        $userIdsByAgentId = DB::table('agents')
            ->pluck('user_id', 'id')
            ->all();

        foreach (['agent_zones', 'controles'] as $tableName) {
            if (! Schema::hasTable($tableName)) {
                continue;
            }

            Schema::table($tableName, function (Blueprint $table): void {
                $table->dropForeign(['agent_id']);
            });

            DB::table($tableName)
                ->select(['id', 'agent_id'])
                ->orderBy('id')
                ->chunkById(100, function ($rows) use ($tableName, $userIdsByAgentId): void {
                    foreach ($rows as $row) {
                        $userId = $userIdsByAgentId[$row->agent_id] ?? null;

                        if ($userId === null) {
                            throw new \RuntimeException(
                                "Impossible de restaurer l’agent {$row->agent_id} dans {$tableName}."
                            );
                        }

                        DB::table($tableName)
                            ->where('id', $row->id)
                            ->update(['agent_id' => $userId]);
                    }
                });

            Schema::table($tableName, function (Blueprint $table): void {
                $table->foreign('agent_id')
                    ->references('id')
                    ->on('users')
                    ->restrictOnDelete();
            });
        }

        Schema::drop('agents');
    }
};
