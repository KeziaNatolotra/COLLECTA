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
        Schema::dropIfExists('recouvrements');

        $recouvrementPermissionIds = DB::table('permissions')
            ->whereIn('nom', ['recouvrements.view', 'recouvrements.create'])
            ->pluck('id');

        DB::table('role_permissions')
            ->whereIn('permission_id', $recouvrementPermissionIds)
            ->delete();
        DB::table('permissions')
            ->whereIn('id', $recouvrementPermissionIds)
            ->delete();

        $permissionId = DB::table('permissions')
            ->where('nom', 'qr.generate')
            ->value('id');
        $roleId = DB::table('roles')
            ->where('nom', 'responsable_commune')
            ->value('id');

        if ($permissionId && $roleId) {
            DB::table('role_permissions')->insertOrIgnore([
                'role_id' => $roleId,
                'permission_id' => $permissionId,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::create('recouvrements', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('obligation_id')->constrained()->restrictOnDelete();
            $table->foreignId('agent_id')->constrained('users')->restrictOnDelete();
            $table->enum('resultat', [
                'promesse_paiement',
                'arrangement_negocie',
                'refus_paiement',
                'contribuable_absent',
            ]);
            $table->text('compte_rendu');
            $table->timestamp('date_recouvrement');
            $table->date('prochaine_relance')->nullable();
            $table->timestamps();
            $table->index(['agent_id', 'date_recouvrement']);
            $table->index(['obligation_id', 'date_recouvrement']);
        });

        foreach ([
            'recouvrements.view' => 'Consulter les recouvrements',
            'recouvrements.create' => 'Enregistrer une relance de recouvrement',
        ] as $name => $description) {
            DB::table('permissions')->insertOrIgnore([
                'nom' => $name,
                'description' => $description,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $permissionIds = DB::table('permissions')
            ->whereIn('nom', ['recouvrements.view', 'recouvrements.create'])
            ->pluck('id');

        foreach (['administrateur', 'agent_collecteur'] as $roleName) {
            $roleId = DB::table('roles')->where('nom', $roleName)->value('id');

            if (! $roleId) {
                continue;
            }

            foreach ($permissionIds as $permissionId) {
                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roleId,
                    'permission_id' => $permissionId,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        $municipalRoleId = DB::table('roles')
            ->where('nom', 'responsable_commune')
            ->value('id');
        $qrGeneratePermissionId = DB::table('permissions')
            ->where('nom', 'qr.generate')
            ->value('id');

        if ($municipalRoleId && $qrGeneratePermissionId) {
            DB::table('role_permissions')
                ->where('role_id', $municipalRoleId)
                ->where('permission_id', $qrGeneratePermissionId)
                ->delete();
        }
    }
};
