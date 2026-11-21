<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const PERMISSIONS = [
        'collectes.view' => 'Consulter les obligations à encaisser dans les zones affectées',
        'collectes.register' => 'Enregistrer un encaissement effectué sur le terrain',
    ];

    public function up(): void
    {
        if (Schema::hasTable('paiements')) {
            Schema::table('paiements', function (Blueprint $table): void {
                $table->string('moyen', 20)->default('mobile_money')->change();
            });
        }

        if (! Schema::hasTable('permissions')) {
            return;
        }

        foreach (self::PERMISSIONS as $name => $description) {
            DB::table('permissions')->insertOrIgnore([
                'nom' => $name,
                'description' => $description,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (! Schema::hasTable('roles') || ! Schema::hasTable('role_permissions')) {
            return;
        }

        $roleId = DB::table('roles')->where('nom', 'agent_collecteur')->value('id');
        if (! $roleId) {
            return;
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('nom', array_keys(self::PERMISSIONS))
            ->pluck('id')
            ->map(fn ($permissionId): array => [
                'role_id' => $roleId,
                'permission_id' => $permissionId,
                'created_at' => now(),
                'updated_at' => now(),
            ])
            ->all();

        if ($permissionIds !== []) {
            DB::table('role_permissions')->insertOrIgnore($permissionIds);
        }
    }

    public function down(): void
    {
        if (
            Schema::hasTable('paiements')
            && DB::table('paiements')->where('moyen', 'especes')->exists()
        ) {
            throw new RuntimeException(
                'Impossible de supprimer le mode espèces tant que des paiements en espèces existent.'
            );
        }

        if (Schema::hasTable('paiements')) {
            Schema::table('paiements', function (Blueprint $table): void {
                $table->enum('moyen', ['mobile_money'])->default('mobile_money')->change();
            });
        }

        if (Schema::hasTable('permissions')) {
            $permissionIds = DB::table('permissions')
                ->whereIn('nom', array_keys(self::PERMISSIONS))
                ->pluck('id');

            if (Schema::hasTable('role_permissions')) {
                DB::table('role_permissions')->whereIn('permission_id', $permissionIds)->delete();
            }

            DB::table('permissions')->whereIn('id', $permissionIds)->delete();
        }
    }
};
