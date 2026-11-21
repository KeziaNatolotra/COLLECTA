<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $rolePermissions = [
            'responsable_commune' => [
                'contribuables.create',
                'agents.create',
            ],
            'responsable_financière' => [
                'controles.register',
            ],
        ];

        foreach ($rolePermissions as $roleName => $permissionNames) {
            $roleId = DB::table('roles')->where('nom', $roleName)->value('id');
            $permissionIds = DB::table('permissions')
                ->whereIn('nom', $permissionNames)
                ->pluck('id');

            if ($roleId && $permissionIds->isNotEmpty()) {
                DB::table('role_permissions')
                    ->where('role_id', $roleId)
                    ->whereIn('permission_id', $permissionIds)
                    ->delete();
            }
        }
    }

    public function down(): void
    {
        $rolePermissions = [
            'responsable_commune' => [
                'contribuables.create',
                'agents.create',
            ],
            'responsable_financière' => [
                'controles.register',
            ],
        ];

        foreach ($rolePermissions as $roleName => $permissionNames) {
            $roleId = DB::table('roles')->where('nom', $roleName)->value('id');
            $permissions = DB::table('permissions')
                ->whereIn('nom', $permissionNames)
                ->pluck('id', 'nom');

            if (! $roleId) {
                continue;
            }

            foreach ($permissionNames as $permissionName) {
                if (! isset($permissions[$permissionName])) {
                    continue;
                }

                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roleId,
                    'permission_id' => $permissions[$permissionName],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }
};
