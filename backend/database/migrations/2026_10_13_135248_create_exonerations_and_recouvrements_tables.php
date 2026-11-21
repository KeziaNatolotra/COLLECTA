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
        Schema::table('obligations', function (Blueprint $table): void {
            $table->decimal('montant_exonere', 15, 2)->default(0)->after('montant_paye');
            $table->string('statut')->default('a_payer')->change();
        });

        Schema::create('exonerations', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('obligation_id')->constrained()->restrictOnDelete();
            $table->text('motif');
            $table->enum('type_exoneration', ['total', 'partielle']);
            $table->decimal('montant_exonere', 15, 2);
            $table->date('date_demande');
            $table->enum('statut', ['en_attente', 'approuvee', 'rejetee'])->default('en_attente');
            $table->foreignId('demande_par')->constrained('users')->restrictOnDelete();
            $table->foreignId('approuve_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('date_decision')->nullable();
            $table->foreignId('inscrit_par')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('date_inscription_comptable')->nullable();
            $table->timestamps();

            $table->index(['statut', 'date_demande']);
            $table->index(['demande_par', 'statut']);
        });

        Schema::create('ecritures_comptables', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('obligation_id')->constrained()->restrictOnDelete();
            $table->foreignId('exoneration_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('enregistre_par')->constrained('users')->restrictOnDelete();
            $table->decimal('montant', 15, 2);
            $table->text('libelle');
            $table->timestamp('date_ecriture');
            $table->timestamps();

            $table->index(['obligation_id', 'date_ecriture']);
        });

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

        $permissionNames = [
            'exonerations.view' => 'Consulter les demandes et écritures d’exonération',
            'exonerations.request' => 'Demander une exonération',
            'exonerations.review' => 'Approuver ou refuser une exonération',
            'exonerations.post' => 'Inscrire une exonération dans le livre de comptes',
            'recouvrements.view' => 'Consulter les recouvrements',
            'recouvrements.create' => 'Enregistrer une relance de recouvrement',
        ];

        foreach ($permissionNames as $name => $description) {
            DB::table('permissions')->insertOrIgnore([
                'nom' => $name,
                'description' => $description,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        $permissions = DB::table('permissions')
            ->whereIn('nom', array_keys($permissionNames))
            ->pluck('id', 'nom');
        $rolePermissions = [
            'administrateur' => array_keys($permissionNames),
            'contribuables' => ['exonerations.view', 'exonerations.request'],
            'responsable_commune' => ['exonerations.view', 'exonerations.review'],
            'responsable_financière' => ['exonerations.view', 'exonerations.post'],
            'agent_collecteur' => ['recouvrements.view', 'recouvrements.create'],
        ];

        foreach ($rolePermissions as $roleName => $names) {
            $roleId = DB::table('roles')->where('nom', $roleName)->value('id');
            if (! $roleId) {
                continue;
            }

            foreach ($names as $name) {
                if (! isset($permissions[$name])) {
                    continue;
                }

                DB::table('role_permissions')->insertOrIgnore([
                    'role_id' => $roleId,
                    'permission_id' => $permissions[$name],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('recouvrements');
        Schema::dropIfExists('ecritures_comptables');
        Schema::dropIfExists('exonerations');

        DB::table('obligations')
            ->whereIn('statut', ['exoneree', 'partiellement_exoneree'])
            ->where('montant_paye', '>', 0)
            ->update(['statut' => 'partiellement_payee']);
        DB::table('obligations')
            ->whereIn('statut', ['exoneree', 'partiellement_exoneree'])
            ->whereDate('date_echeance', '<', today())
            ->update(['statut' => 'en_retard']);
        DB::table('obligations')
            ->whereIn('statut', ['exoneree', 'partiellement_exoneree'])
            ->update(['statut' => 'a_payer']);

        Schema::table('obligations', function (Blueprint $table): void {
            $table->dropColumn('montant_exonere');
            $table->enum('statut', [
                'a_payer',
                'partiellement_payee',
                'payee',
                'annulee',
                'en_retard',
            ])->default('a_payer')->change();
        });

        $permissionIds = DB::table('permissions')
            ->whereIn('nom', [
                'exonerations.view',
                'exonerations.request',
                'exonerations.review',
                'exonerations.post',
                'recouvrements.view',
                'recouvrements.create',
            ])
            ->pluck('id');
        DB::table('role_permissions')->whereIn('permission_id', $permissionIds)->delete();
        DB::table('permissions')->whereIn('id', $permissionIds)->delete();
    }
};
