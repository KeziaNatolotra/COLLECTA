<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $staffRoleIds = DB::table('roles')
            ->whereIn('nom', ['responsable_financière', 'agent_collecteur'])
            ->select('id');
        $initiatePermissionIds = DB::table('permissions')
            ->where('nom', 'paiements.initiate')
            ->select('id');

        DB::table('role_permissions')
            ->whereIn('role_id', $staffRoleIds)
            ->whereIn('permission_id', $initiatePermissionIds)
            ->delete();
    }

    public function down(): void
    {
        $permissionId = DB::table('permissions')
            ->where('nom', 'paiements.initiate')
            ->value('id');

        if (!$permissionId) {
            return;
        }

        $staffRoles = DB::table('roles')
            ->whereIn('nom', ['responsable_financière', 'agent_collecteur'])
            ->get(['id']);

        foreach ($staffRoles as $role) {
            DB::table('role_permissions')->insertOrIgnore([
                'role_id' => $role->id,
                'permission_id' => $permissionId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
};
