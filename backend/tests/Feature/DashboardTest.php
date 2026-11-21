<?php

use App\Models\AuditLog;
use App\Models\Contribuable;
use App\Models\Controle;
use App\Models\Exoneration;
use App\Models\Fokontany;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\Periodicite;
use App\Models\Role;
use App\Models\Taxe;
use App\Models\Transaction;
use App\Models\User;
use App\Models\Zone;
use App\Notifications\UserLoginNotification;
use Illuminate\Support\Facades\DB;

function dashboardUserWithPermissions(array $permissions): User
{
    $role = Role::create([
        'nom' => 'dashboard-test-'.uniqid(),
        'description' => 'Rôle de test du tableau de bord',
        'is_active' => true,
    ]);

    $permissionIds = collect($permissions)->map(fn (string $permission) => DB::table('permissions')->insertGetId([
        'nom' => $permission,
        'description' => $permission,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]));
    $role->permissions()->attach($permissionIds);

    return User::factory()->create(['role' => $role->nom]);
}

test('the authenticated-user API returns the current user', function () {
    $user = User::factory()->create();

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('user.id', $user->id);
});

test('guests are denied access to the authenticated-user API', function () {
    $this->getJson('/api/user')->assertUnauthorized();
});

test('guests are denied access to the dashboard overview', function () {
    $this->getJson('/api/dashboard/overview')->assertUnauthorized();
});

test('the dashboard overview only exposes metrics granted to the current role', function () {
    $user = dashboardUserWithPermissions(['obligations.view']);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('stats.taxpayers', null)
        ->assertJsonPath('stats.active_agents', null)
        ->assertJsonPath('stats.obligations', 0)
        ->assertJsonPath('stats.late_obligations', 0)
        ->assertJsonPath('stats.month_revenue', null)
        ->assertJsonPath('monthly_revenue', [])
        ->assertJsonPath('recent_payments', [])
        ->assertJsonPath('top_taxpayers', [])
        ->assertJsonPath('monthly_obligations', [])
        ->assertJsonPath('admin_dashboard', null);
});

test('the administrator dashboard returns user distribution, activity, and alerts', function () {
    $administratorRole = Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur',
        'is_active' => true,
    ]);
    $permissionIds = collect([
        'users.view',
        'audit.view',
        'notifications.view',
        'controles.analyze',
    ])->map(fn (string $permission) => DB::table('permissions')->insertGetId([
        'nom' => $permission,
        'description' => $permission,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]));
    $administratorRole->permissions()->attach($permissionIds);

    $administrator = User::factory()->create(['role' => 'administrateur']);
    $taxpayer = User::factory()->create(['role' => 'contribuables']);
    $collector = User::factory()->create(['role' => 'agent_collecteur']);
    User::factory()->create([
        'role' => 'responsable_commune',
        'is_active' => false,
    ]);

    Controle::create([
        'client_operation_id' => 'dashboard-anomaly-test-'.uniqid(),
        'agent_id' => $collector->agent->id,
        'contribuable_id' => $taxpayer->id,
        'qr_code' => 'DASHBOARD-ANOMALY-TEST',
        'statut' => 'anomalie',
        'effectue_at' => now(),
    ]);

    AuditLog::create([
        'actor_id' => $administrator->id,
        'action' => 'user.created',
        'description' => 'Création utilisateur',
    ]);
    $administrator->notify(new UserLoginNotification($taxpayer));

    $this->actingAs($administrator, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('admin_dashboard.stats.total_users', 4)
        ->assertJsonPath('admin_dashboard.stats.active_users', 3)
        ->assertJsonPath('admin_dashboard.stats.taxpayers', 1)
        ->assertJsonPath('admin_dashboard.stats.collectors', 1)
        ->assertJsonPath('admin_dashboard.alerts.disabled_accounts', 1)
        ->assertJsonPath('admin_dashboard.alerts.unusual_operations', 1)
        ->assertJsonPath('financial_dashboard', null)
        ->assertJsonFragment(['description' => 'Création utilisateur'])
        ->assertJsonFragment([
            'action' => 'Connexion',
            'actor_role' => 'contribuables',
        ])
        ->assertJsonFragment(['role' => 'contribuables', 'total' => 1]);
});

test('the taxpayer dashboard returns monthly obligation amounts scoped to the current taxpayer', function () {
    $this->travelTo(now()->setDate(2026, 11, 14)->setTime(12, 0));

    $role = Role::create([
        'nom' => 'contribuables',
        'description' => 'Contribuable',
        'is_active' => true,
    ]);
    $permissionId = DB::table('permissions')->insertGetId([
        'nom' => 'obligations.view',
        'description' => 'Voir les obligations',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $role->permissions()->attach($permissionId);

    $taxpayer = User::factory()->create(['role' => 'contribuables']);
    $otherTaxpayer = User::factory()->create(['role' => 'contribuables']);
    $periodicity = Periodicite::create([
        'code' => 'dashboard-history-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $tax = Taxe::create([
        'code' => 'DASHBOARD-HISTORY-TAX',
        'libelle' => 'Taxe communale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 8500,
        'periodicite_id' => $periodicity->id,
        'date_debut' => today(),
        'is_active' => true,
    ]);
    $previousObligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => now()->subMonth()->startOfMonth()->toDateString(),
        'periode_fin' => now()->subMonth()->endOfMonth()->toDateString(),
        'date_echeance' => today()->subMonth()->addDays(10)->toDateString(),
        'montant_du' => 8500,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);
    $previousObligation->created_at = now()->subMonth()->startOfMonth()->addDays(5);
    $previousObligation->save();

    Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => now()->startOfMonth()->toDateString(),
        'periode_fin' => now()->endOfMonth()->toDateString(),
        'date_echeance' => today()->addDays(10)->toDateString(),
        'montant_du' => 8500,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);

    Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $otherTaxpayer->id,
        'periode_debut' => now()->startOfMonth()->toDateString(),
        'periode_fin' => now()->endOfMonth()->toDateString(),
        'date_echeance' => today()->addDays(10)->toDateString(),
        'montant_du' => 12000,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);

    $this->actingAs($taxpayer, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('monthly_obligations', [
            ['period' => '2026-10', 'total' => 8500],
            ['period' => '2026-11', 'total' => 8500],
        ]);
});

test('the collector dashboard returns assigned areas and today activity only', function () {
    $this->travelTo(now()->setDate(2026, 11, 14)->setTime(12, 0));

    $agentRole = Role::create([
        'nom' => 'agent_collecteur',
        'description' => 'Agent collecteur',
        'is_active' => true,
    ]);
    $permissionIds = collect([
        'collectes.view',
        'paiements.view',
        'contribuables.view',
        'obligations.view',
        'controles.view',
        'zones.view',
        'offline.sync',
    ])->map(function (string $permission): int {
        return DB::table('permissions')->where('nom', $permission)->value('id')
            ?? DB::table('permissions')->insertGetId([
                'nom' => $permission,
                'description' => $permission,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
    });
    $agentRole->permissions()->attach($permissionIds);

    $agentUser = User::factory()->create([
        'nom' => 'Ranaivo',
        'prenom' => 'Tiana',
        'role' => 'agent_collecteur',
    ]);
    $otherAgent = User::factory()->create(['role' => 'agent_collecteur']);
    $assignedZone = Zone::create(['nom' => 'Zone assignée']);
    $unassignedZone = Zone::create(['nom' => 'Zone externe']);
    $agentUser->agent->zonesAssignees()->attach($assignedZone->id);
    $assignedFokontany = Fokontany::create(['nom' => 'Fokontany assigné']);
    $unassignedFokontany = Fokontany::create(['nom' => 'Fokontany externe']);

    $controlledTaxpayer = User::factory()->create([
        'nom' => 'Rakoto',
        'prenom' => 'Mina',
        'role' => 'contribuables',
    ]);
    $toDoTaxpayer = User::factory()->create([
        'nom' => 'Rabe',
        'prenom' => 'Jean',
        'role' => 'contribuables',
    ]);
    $outsideTaxpayer = User::factory()->create(['role' => 'contribuables']);

    Contribuable::create([
        'user_id' => $controlledTaxpayer->id,
        'reference' => 'REF-COLLECTOR-CHECKED',
        'zone_id' => $assignedZone->id,
        'fokontany_id' => $assignedFokontany->id,
    ]);
    Contribuable::create([
        'user_id' => $toDoTaxpayer->id,
        'reference' => 'REF-COLLECTOR-TODO',
        'zone_id' => $assignedZone->id,
        'fokontany_id' => $assignedFokontany->id,
    ]);
    Contribuable::create([
        'user_id' => $outsideTaxpayer->id,
        'reference' => 'REF-COLLECTOR-OUTSIDE',
        'zone_id' => $unassignedZone->id,
        'fokontany_id' => $unassignedFokontany->id,
    ]);

    $periodicity = Periodicite::create([
        'code' => 'collector-dashboard-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $tax = Taxe::create([
        'code' => 'COLLECTOR-DASHBOARD-TAX',
        'libelle' => 'Taxe locale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 20000,
        'periodicite_id' => $periodicity->id,
        'date_debut' => today(),
        'is_active' => true,
    ]);
    $dueObligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $controlledTaxpayer->id,
        'periode_debut' => today()->startOfMonth()->toDateString(),
        'periode_fin' => today()->endOfMonth()->toDateString(),
        'date_echeance' => today()->subDay()->toDateString(),
        'montant_du' => 20000,
        'montant_paye' => 3000,
        'statut' => 'partiellement_payee',
    ]);
    Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $outsideTaxpayer->id,
        'periode_debut' => today()->startOfMonth()->toDateString(),
        'periode_fin' => today()->endOfMonth()->toDateString(),
        'date_echeance' => today()->subDay()->toDateString(),
        'montant_du' => 10000,
        'montant_paye' => 0,
        'statut' => 'en_retard',
    ]);

    Paiement::create([
        'obligation_id' => $dueObligation->id,
        'initiateur_id' => $agentUser->id,
        'montant' => 3000,
        'moyen' => 'especes',
        'statut' => 'succes',
    ]);
    $yesterdayPayment = Paiement::create([
        'obligation_id' => $dueObligation->id,
        'initiateur_id' => $agentUser->id,
        'montant' => 5000,
        'moyen' => 'especes',
        'statut' => 'succes',
    ]);
    $yesterdayPayment->created_at = now()->subDay();
    $yesterdayPayment->save();
    Paiement::create([
        'obligation_id' => $dueObligation->id,
        'initiateur_id' => $agentUser->id,
        'montant' => 9000,
        'moyen' => 'especes',
        'statut' => 'echec',
    ]);
    Paiement::create([
        'obligation_id' => $dueObligation->id,
        'initiateur_id' => $otherAgent->id,
        'montant' => 1000,
        'moyen' => 'especes',
        'statut' => 'succes',
    ]);

    $control = Controle::create([
        'client_operation_id' => 'cb31c0da-3a65-4e8d-a5a2-f1d82dfcb0a1',
        'agent_id' => $agentUser->agent->id,
        'contribuable_id' => $controlledTaxpayer->id,
        'qr_code' => 'COLLECTOR-DASHBOARD-CONTROL',
        'statut' => 'anomalie',
        'observation' => 'Vérification à poursuivre',
        'effectue_at' => now(),
        'synchronise_at' => now(),
    ]);
    Controle::create([
        'client_operation_id' => '9d1c9df8-32bd-4af0-aa69-b869c41f9730',
        'agent_id' => $otherAgent->agent->id,
        'contribuable_id' => $toDoTaxpayer->id,
        'qr_code' => 'OTHER-AGENT-CONTROL',
        'statut' => 'conforme',
        'effectue_at' => now(),
        'synchronise_at' => now(),
    ]);

    $this->actingAs($agentUser, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('collector_dashboard.stats.today_collections', 1)
        ->assertJsonPath('collector_dashboard.stats.today_amount', 3000)
        ->assertJsonPath('collector_dashboard.stats.controlled_taxpayers', 1)
        ->assertJsonPath('collector_dashboard.agent.zones', ['Zone assignée'])
        ->assertJsonPath('collector_dashboard.agent.fokontany', ['Fokontany assigné'])
        ->assertJsonPath('collector_dashboard.due_obligations.0.taxpayer', 'Rakoto Mina')
        ->assertJsonPath('collector_dashboard.due_obligations.0.remaining_amount', 17000)
        ->assertJsonPath('collector_dashboard.recent_controls.0.id', $control->id)
        ->assertJsonPath('collector_dashboard.recent_controls.0.status', 'anomalie')
        ->assertJsonPath('collector_dashboard.controls_to_do.0.reference', 'REF-COLLECTOR-TODO')
        ->assertJsonPath('collector_dashboard.last_sync_at', now()->toISOString());
});

test('the financial manager dashboard summarizes confirmed revenue and outstanding balances', function () {
    $this->travelTo(now()->setDate(2026, 11, 14)->setTime(12, 0));

    $financeRole = Role::create([
        'nom' => 'responsable_financière',
        'description' => 'Responsable financière',
        'is_active' => true,
    ]);
    $permissionIds = collect([
        'paiements.view',
        'paiements.verify',
        'transactions.verify',
        'transactions.anomalies',
        'taxes.view',
        'obligations.view',
        'exonerations.view',
    ])->map(function (string $permission): int {
        return DB::table('permissions')->where('nom', $permission)->value('id')
            ?? DB::table('permissions')->insertGetId([
                'nom' => $permission,
                'description' => $permission,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
    });
    $financeRole->permissions()->attach($permissionIds);

    $financialManager = User::factory()->create([
        'role' => 'responsable_financière',
    ]);
    $taxpayer = User::factory()->create([
        'nom' => 'Rakoto',
        'prenom' => 'Mina',
        'role' => 'contribuables',
    ]);
    $periodicity = Periodicite::create([
        'code' => 'financial-dashboard-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $tax = Taxe::create([
        'code' => 'FINANCIAL-DASHBOARD-TAX',
        'libelle' => 'Taxe locale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 1000,
        'periodicite_id' => $periodicity->id,
        'date_debut' => today(),
        'is_active' => true,
    ]);
    $redevance = Taxe::create([
        'code' => 'FINANCIAL-DASHBOARD-FEE',
        'libelle' => 'Redevance communale',
        'nature' => 'redevance',
        'type_montant' => 'fixe',
        'montant_fixe' => 2000,
        'periodicite_id' => $periodicity->id,
        'date_debut' => today(),
        'is_active' => true,
    ]);

    $paidTaxObligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-11-01',
        'periode_fin' => '2026-11-30',
        'date_echeance' => today(),
        'montant_du' => 1000,
        'montant_paye' => 1000,
        'statut' => 'payee',
    ]);
    Paiement::create([
        'obligation_id' => $paidTaxObligation->id,
        'initiateur_id' => $taxpayer->id,
        'montant' => 1000,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);

    $paidFeeObligation = Obligation::create([
        'taxe_id' => $redevance->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-10-01',
        'periode_fin' => '2026-10-31',
        'date_echeance' => today(),
        'montant_du' => 2000,
        'montant_paye' => 2000,
        'statut' => 'payee',
    ]);
    $olderPayment = Paiement::create([
        'obligation_id' => $paidFeeObligation->id,
        'initiateur_id' => $taxpayer->id,
        'montant' => 2000,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);
    $olderPayment->created_at = now()->subMonth();
    $olderPayment->save();

    $pendingObligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-12-01',
        'periode_fin' => '2026-12-31',
        'date_echeance' => today()->addMonth(),
        'montant_du' => 5000,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);
    $pendingPayment = Paiement::create([
        'obligation_id' => $pendingObligation->id,
        'initiateur_id' => $taxpayer->id,
        'montant' => 2500,
        'moyen' => 'mobile_money',
        'statut' => 'pending',
    ]);
    Transaction::create([
        'paiement_id' => $pendingPayment->id,
        'reference_externe' => 'FINANCIAL-DASHBOARD-PENDING',
        'operateur' => 'mvola',
        'numero_telephone' => '0340000000',
        'statut' => 'pending',
    ]);

    $partialObligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-09-01',
        'periode_fin' => '2026-09-30',
        'date_echeance' => today()->subDay(),
        'montant_du' => 4000,
        'montant_paye' => 1000,
        'statut' => 'partiellement_payee',
    ]);
    Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-08-01',
        'periode_fin' => '2026-08-31',
        'date_echeance' => today()->subDay(),
        'montant_du' => 1500,
        'montant_paye' => 0,
        'statut' => 'en_retard',
    ]);
    Obligation::create([
        'taxe_id' => $redevance->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-12-01',
        'periode_fin' => '2026-12-31',
        'date_echeance' => today()->addDays(5),
        'montant_du' => 900,
        'montant_paye' => 0,
        'statut' => 'a_payer',
    ]);
    $exoneratedObligation = Obligation::create([
        'taxe_id' => $redevance->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => '2026-07-01',
        'periode_fin' => '2026-07-31',
        'date_echeance' => today()->addDays(10),
        'montant_du' => 2000,
        'montant_paye' => 0,
        'montant_exonere' => 600,
        'statut' => 'a_payer',
    ]);
    Exoneration::create([
        'obligation_id' => $exoneratedObligation->id,
        'motif' => 'Exonération enregistrée pour le tableau de bord',
        'type_exoneration' => 'partielle',
        'montant_exonere' => 600,
        'date_demande' => today()->toDateString(),
        'statut' => 'approuvee',
        'demande_par' => $taxpayer->id,
        'approuve_par' => $financialManager->id,
        'date_decision' => now(),
        'inscrit_par' => $financialManager->id,
        'date_inscription_comptable' => now(),
    ]);

    $this->actingAs($financialManager, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('financial_dashboard.stats.total_collected', 3000)
        ->assertJsonPath('financial_dashboard.stats.total_unpaid', 11800)
        ->assertJsonPath('financial_dashboard.stats.registered_payments', 2)
        ->assertJsonPath('financial_dashboard.stats.overdue_obligations', 2)
        ->assertJsonPath('financial_dashboard.revenue_periods.daily', 1000)
        ->assertJsonPath('financial_dashboard.revenue_periods.monthly', 1000)
        ->assertJsonPath('financial_dashboard.revenue_periods.annual', 3000)
        ->assertJsonPath('financial_dashboard.payment_breakdown.0.nature', 'redevance')
        ->assertJsonPath('financial_dashboard.pending_payments.0.reference', 'FINANCIAL-DASHBOARD-PENDING')
        ->assertJsonPath('financial_dashboard.pending_payments.0.callback_received', false)
        ->assertJsonPath('financial_dashboard.partial_obligations.0.remaining_amount', 3000)
        ->assertJsonPath('financial_dashboard.exonerations.total', 1)
        ->assertJsonPath('financial_dashboard.exonerations.total_amount', 600)
        ->assertJsonPath('financial_dashboard.alerts.unconfirmed_payments', 1)
        ->assertJsonPath('financial_dashboard.alerts.duplicate_references', 0);
});

test('the dashboard exposes recent logins only to administrators with notification access', function () {
    $administratorRole = Role::create([
        'nom' => 'administrateur',
        'description' => 'Administrateur',
        'is_active' => true,
    ]);
    $notificationPermissionId = DB::table('permissions')->insertGetId([
        'nom' => 'notifications.view',
        'description' => 'Voir les notifications',
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $administratorRole->permissions()->attach($notificationPermissionId);

    $administrator = User::factory()->create(['role' => 'administrateur']);
    $connectedUser = User::factory()->create([
        'nom' => 'Rakoto',
        'prenom' => 'Mina',
        'role' => 'contribuables',
    ]);
    $administrator->notify(new UserLoginNotification($connectedUser));

    $otherRole = Role::create([
        'nom' => 'dashboard-viewer',
        'description' => 'Utilisateur non administrateur',
        'is_active' => true,
    ]);
    $otherRole->permissions()->attach($notificationPermissionId);
    $otherViewer = User::factory()->create(['role' => $otherRole->nom]);

    $this->actingAs($administrator, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('recent_logins.0.user_name', 'Mina Rakoto')
        ->assertJsonPath('recent_logins.0.user_role', 'contribuables')
        ->assertJsonPath('recent_logins.0.id', DB::table('notifications')
            ->where('notifiable_id', $administrator->id)
            ->where('type', UserLoginNotification::class)
            ->value('id'));

    $this->actingAs($otherViewer, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('recent_logins', []);
});

test('the dashboard overview loads all permitted summaries', function () {
    $user = dashboardUserWithPermissions([
        'contribuables.view',
        'paiements.view',
        'obligations.view',
        'agents.view',
    ]);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('stats.taxpayers', 0)
        ->assertJsonPath('stats.active_agents', 0)
        ->assertJsonPath('stats.obligations', 0)
        ->assertJsonPath('stats.late_obligations', 0)
        ->assertJsonPath('stats.month_revenue', 0)
        ->assertJsonPath('monthly_revenue', [])
        ->assertJsonPath('obligation_statuses', [])
        ->assertJsonPath('recent_payments', [])
        ->assertJsonPath('top_taxpayers', []);
});

test('the dashboard overview returns authorized monthly revenue and recent activity', function () {
    $viewer = dashboardUserWithPermissions([
        'contribuables.view',
        'paiements.view',
        'obligations.view',
        'agents.view',
    ]);
    $taxpayer = User::factory()->create([
        'nom' => 'Rakoto',
        'prenom' => 'Mina',
        'role' => 'contribuables',
    ]);
    $periodicity = Periodicite::create([
        'code' => 'dashboard-monthly',
        'libelle' => 'Mensuelle',
        'frequence' => 'mensuelle',
        'is_active' => true,
    ]);
    $tax = Taxe::create([
        'code' => 'DASHBOARD-TAX',
        'libelle' => 'Taxe communale',
        'nature' => 'taxe',
        'type_montant' => 'fixe',
        'montant_fixe' => 12500,
        'periodicite_id' => $periodicity->id,
        'date_debut' => today(),
        'is_active' => true,
    ]);
    $obligation = Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => now()->startOfMonth()->toDateString(),
        'periode_fin' => now()->endOfMonth()->toDateString(),
        'date_echeance' => today()->addDays(10)->toDateString(),
        'montant_du' => 12500,
        'montant_paye' => 12500,
        'statut' => 'payee',
    ]);
    Obligation::create([
        'taxe_id' => $tax->id,
        'contribuable_id' => $taxpayer->id,
        'periode_debut' => now()->subMonth()->startOfMonth()->toDateString(),
        'periode_fin' => now()->subMonth()->endOfMonth()->toDateString(),
        'date_echeance' => today()->subDay()->toDateString(),
        'montant_du' => 1000,
        'montant_paye' => 0,
        'statut' => 'en_retard',
    ]);
    $payment = Paiement::create([
        'obligation_id' => $obligation->id,
        'initiateur_id' => $viewer->id,
        'montant' => 12500,
        'moyen' => 'mobile_money',
        'statut' => 'succes',
    ]);

    $this->actingAs($viewer, 'sanctum')
        ->getJson('/api/dashboard/overview')
        ->assertOk()
        ->assertJsonPath('stats.taxpayers', 1)
        ->assertJsonPath('stats.obligations', 2)
        ->assertJsonPath('stats.late_obligations', 1)
        ->assertJsonPath('stats.month_revenue', 12500)
        ->assertJsonPath('monthly_revenue.0.total', 12500)
        ->assertJsonPath('obligation_statuses.payee', 1)
        ->assertJsonPath('obligation_statuses.en_retard', 1)
        ->assertJsonPath('recent_payments.0.id', $payment->id)
        ->assertJsonPath('recent_payments.0.taxpayer', 'Rakoto Mina')
        ->assertJsonPath('top_taxpayers.0.total_paid', 12500);
});
