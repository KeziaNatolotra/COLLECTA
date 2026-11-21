<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Controle;
use App\Models\Exoneration;
use App\Models\Fokontany;
use App\Models\Obligation;
use App\Models\Paiement;
use App\Models\User;
use App\Notifications\UserLoginNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        $isAdministrator = $user->role === 'administrateur';
        $isCollector = $user->role === 'agent_collecteur';
        $canViewTaxpayers = $user->hasPermission('contribuables.view');
        $canViewPayments = ! $isAdministrator && $user->hasPermission('paiements.view');
        $canViewObligations = ! $isAdministrator && $user->hasPermission('obligations.view');
        $canViewAgents = $user->hasPermission('agents.view');

        $now = now();
        $periodStart = $now->copy()->startOfMonth()->subMonths(5);
        $periodExpression = match (DB::connection()->getDriverName()) {
            'sqlite' => "strftime('%Y-%m', created_at)",
            'pgsql' => "TO_CHAR(created_at, 'YYYY-MM')",
            default => "DATE_FORMAT(created_at, '%Y-%m')",
        };
        $monthlyRevenue = [];
        $monthlyObligations = [];
        $recentPayments = [];
        $topTaxpayers = [];
        $obligationStatuses = [];
        $obligationCount = 0;
        $lateObligationCount = 0;
        $monthRevenue = 0.0;
        $monthCashRevenue = null;
        $recentLogins = [];

        if ($canViewPayments) {
            $paidPayments = $this->paymentsFor($user)
                ->where('paiements.statut', 'succes');

            if (! $isCollector) {
                $monthRevenue = (float) (clone $paidPayments)
                    ->whereBetween('paiements.created_at', [$now->copy()->startOfMonth(), $now])
                    ->sum('montant');

                $monthlyRevenue = (clone $paidPayments)
                    ->whereBetween('paiements.created_at', [$periodStart, $now])
                    ->selectRaw("{$periodExpression} as period, SUM(paiements.montant) as total")
                    ->groupBy('period')
                    ->orderBy('period')
                    ->get()
                    ->map(fn ($row): array => [
                        'period' => $row->period,
                        'total' => (float) $row->total,
                    ])
                    ->all();
            }

            $recentPayments = $this->paymentsFor($user)
                ->with([
                    'obligation.contribuable:id,nom,prenom',
                    'obligation.taxe:id,libelle',
                    'transaction:id,paiement_id,operateur,statut',
                ])
                ->latest()
                ->limit(5)
                ->get()
                ->map(fn (Paiement $payment): array => [
                    'id' => $payment->id,
                    'amount' => (float) $payment->montant,
                    'status' => $payment->statut,
                    'created_at' => $payment->created_at?->toISOString(),
                    'taxpayer' => trim(
                        ($payment->obligation?->contribuable?->nom ?? '')
                        .' '
                        .($payment->obligation?->contribuable?->prenom ?? '')
                    ),
                    'tax' => $payment->obligation?->taxe?->libelle,
                    'operator' => $payment->transaction?->operateur,
                    'moyen' => $payment->moyen,
                    'remaining_amount' => (float) ($payment->obligation?->reste_a_payer ?? 0),
                ])
                ->all();

            if ($canViewTaxpayers && ! $isCollector) {
                $topTaxpayers = (clone $paidPayments)
                    ->whereBetween('paiements.created_at', [$periodStart, $now])
                    ->join('obligations', 'paiements.obligation_id', '=', 'obligations.id')
                    ->join('users', 'obligations.contribuable_id', '=', 'users.id')
                    ->select(['users.id', 'users.nom', 'users.prenom'])
                    ->selectRaw('SUM(paiements.montant) as total_paid')
                    ->groupBy('users.id', 'users.nom', 'users.prenom')
                    ->orderByDesc('total_paid')
                    ->limit(5)
                    ->get()
                    ->map(fn ($taxpayer): array => [
                        'id' => $taxpayer->id,
                        'name' => trim($taxpayer->nom.' '.$taxpayer->prenom),
                        'total_paid' => (float) $taxpayer->total_paid,
                    ])
                    ->all();
            }
        }

        $obligationQuery = $this->obligationsFor($user);

        if ($canViewObligations && ! $isCollector) {
            $obligationStatuses = (clone $obligationQuery)
                ->select(['statut'])
                ->selectRaw('COUNT(*) as total')
                ->groupBy('statut')
                ->pluck('total', 'statut')
                ->map(fn ($total): int => (int) $total)
                ->all();

            $obligationCount = array_sum($obligationStatuses);
            $lateObligationCount = $obligationStatuses['en_retard'] ?? 0;
        }

        if ($user->role === 'contribuables' && $canViewObligations) {
            $monthlyObligations = (clone $obligationQuery)
                ->whereBetween('obligations.created_at', [$periodStart, $now])
                ->selectRaw("{$periodExpression} as period, SUM(obligations.montant_du) as total")
                ->groupBy('period')
                ->orderBy('period')
                ->get()
                ->map(fn ($row): array => [
                    'period' => $row->period,
                    'total' => (float) $row->total,
                ])
                ->all();
        }

        if ($isAdministrator && $user->hasPermission('notifications.view')) {
            $recentLogins = $user->notifications()
                ->where('type', UserLoginNotification::class)
                ->latest()
                ->limit(5)
                ->get()
                ->map(fn ($notification): array => [
                    'id' => $notification->id,
                    'user_name' => $notification->data['user_name'] ?? 'Utilisateur',
                    'user_role' => $notification->data['user_role'] ?? '',
                    'created_at' => $notification->created_at?->toISOString(),
                ])
                ->all();
        }

        $adminDashboard = null;
        $collectorDashboard = null;
        $financialDashboard = null;

        if ($isCollector) {
            $agent = $user->agent;
            abort_unless($agent, 403, __('Le profil de cet agent est introuvable.'));

            $canViewCollections = $user->hasPermission('collectes.view')
                && $user->hasPermission('paiements.view');
            $canViewControls = $user->hasPermission('controles.view');
            $canViewZones = $user->hasPermission('zones.view');
            $zoneRows = $canViewZones
                ? $agent->zonesAssignees()->orderBy('zones.nom')->get(['zones.id', 'zones.nom'])
                : collect();
            $zoneIds = $zoneRows->pluck('id');
            $todayStart = $now->copy()->startOfDay();
            $controlsQuery = Controle::query()->where('agent_id', $agent->id);
            $todayPaymentStats = $canViewCollections
                ? $this->paymentsFor($user)
                    ->where('paiements.statut', 'succes')
                    ->whereBetween('paiements.created_at', [$todayStart, $now])
                    ->selectRaw('COUNT(*) as total, COALESCE(SUM(paiements.montant), 0) as amount')
                    ->first()
                : null;
            $cashReconciliationStats = $canViewCollections
                ? $this->paymentsFor($user)
                    ->where('paiements.moyen', 'especes')
                    ->where('paiements.statut', 'pending')
                    ->selectRaw('COALESCE(SUM(paiements.montant), 0) as collected')
                    ->selectRaw(
                        'COALESCE(SUM(CASE WHEN paiements.virement_effectue_at IS NOT NULL THEN paiements.virement_montant ELSE 0 END), 0) as transferred'
                    )
                    ->first()
                : null;
            $todayControlStats = $canViewControls
                ? (clone $controlsQuery)
                    ->whereBetween('effectue_at', [$todayStart, $now])
                    ->selectRaw('COUNT(DISTINCT contribuable_id) as taxpayers')
                    ->first()
                : null;
            $fokontanyNames = $canViewTaxpayers && $zoneIds->isNotEmpty()
                ? Fokontany::query()
                    ->whereHas('contribuables', fn (Builder $query) => $query
                        ->whereIn('zone_id', $zoneIds)
                        ->whereHas('user', fn (Builder $users) => $users
                            ->where('role', 'contribuables')
                            ->where('is_active', true)))
                    ->orderBy('nom')
                    ->pluck('nom')
                    ->all()
                : [];
            $dueObligations = $canViewObligations
                ? (clone $obligationQuery)
                    ->with([
                        'contribuable:id,nom,prenom',
                        'contribuable.contribuable:id,user_id,reference',
                        'taxe:id,libelle',
                    ])
                    ->whereIn('statut', ['a_payer', 'en_retard', 'partiellement_payee'])
                    ->whereRaw('montant_du > montant_paye + montant_exonere')
                    ->orderBy('date_echeance')
                    ->limit(5)
                    ->get()
                    ->map(fn (Obligation $obligation): array => [
                        'id' => $obligation->id,
                        'taxpayer' => trim(
                            ($obligation->contribuable?->nom ?? '')
                            .' '
                            .($obligation->contribuable?->prenom ?? '')
                        ),
                        'reference' => $obligation->contribuable?->contribuable?->reference,
                        'tax' => $obligation->taxe?->libelle,
                        'remaining_amount' => (float) $obligation->reste_a_payer,
                        'due_date' => $obligation->date_echeance?->toDateString(),
                        'status' => $obligation->statut,
                    ])
                    ->all()
                : [];
            $recentControls = $canViewControls
                ? (clone $controlsQuery)
                    ->with([
                        'contribuable:id,nom,prenom',
                        'contribuable.contribuable:id,user_id,reference,zone_id,fokontany_id',
                        'contribuable.contribuable.zone:id,nom',
                        'contribuable.contribuable.fokontany:id,nom',
                    ])
                    ->orderByDesc('effectue_at')
                    ->limit(5)
                    ->get()
                    ->map(fn (Controle $control): array => [
                        'id' => $control->id,
                        'taxpayer' => trim(
                            ($control->contribuable?->nom ?? '')
                            .' '
                            .($control->contribuable?->prenom ?? '')
                        ),
                        'reference' => $control->contribuable?->contribuable?->reference,
                        'zone' => $control->contribuable?->contribuable?->zone?->nom,
                        'fokontany' => $control->contribuable?->contribuable?->fokontany?->nom,
                        'status' => $control->statut,
                        'observation' => $control->observation,
                        'effectue_at' => $control->effectue_at?->toISOString(),
                    ])
                    ->all()
                : [];
            $controlsToDo = $canViewControls && $canViewTaxpayers && $zoneIds->isNotEmpty()
                ? User::query()
                    ->where('role', 'contribuables')
                    ->where('is_active', true)
                    ->whereHas('contribuable', fn (Builder $profile) => $profile
                        ->whereIn('zone_id', $zoneIds))
                    ->whereDoesntHave('controlesCommeContribuable', fn (Builder $controls) => $controls
                        ->where('agent_id', $agent->id)
                        ->whereBetween('effectue_at', [$todayStart, $now]))
                    ->with([
                        'contribuable:id,user_id,reference,zone_id,fokontany_id',
                        'contribuable.zone:id,nom',
                        'contribuable.fokontany:id,nom',
                    ])
                    ->select(['id', 'nom', 'prenom'])
                    ->orderBy('nom')
                    ->limit(5)
                    ->get()
                    ->map(fn (User $taxpayer): array => [
                        'id' => $taxpayer->id,
                        'name' => trim(($taxpayer->prenom ?? '').' '.$taxpayer->nom),
                        'reference' => $taxpayer->contribuable?->reference,
                        'zone' => $taxpayer->contribuable?->zone?->nom,
                        'fokontany' => $taxpayer->contribuable?->fokontany?->nom,
                    ])
                    ->all()
                : [];
            $lastSyncAt = $user->hasPermission('offline.sync')
                ? $controlsQuery->max('synchronise_at')
                : null;

            $collectorDashboard = [
                'agent' => [
                    'zones' => $zoneRows->pluck('nom')->all(),
                    'fokontany' => $fokontanyNames,
                ],
                'stats' => [
                    'today_collections' => $todayPaymentStats === null ? null : (int) $todayPaymentStats->total,
                    'today_amount' => $todayPaymentStats === null ? null : (float) $todayPaymentStats->amount,
                    'controlled_taxpayers' => $todayControlStats === null ? null : (int) $todayControlStats->taxpayers,
                ],
                'cash_reconciliation' => $cashReconciliationStats === null ? null : [
                    'collected' => (float) $cashReconciliationStats->collected,
                    'transferred' => (float) $cashReconciliationStats->transferred,
                    'difference' => round(max(
                        0,
                        (float) $cashReconciliationStats->collected
                            - (float) $cashReconciliationStats->transferred
                    ), 2),
                ],
                'due_obligations' => $dueObligations,
                'recent_controls' => $recentControls,
                'controls_to_do' => $controlsToDo,
                'last_sync_at' => $lastSyncAt === null
                    ? null
                    : Carbon::parse($lastSyncAt)->toISOString(),
            ];
        }

        if ($user->role === 'responsable_financière') {
            $financialDashboard = $this->financialDashboard($user, $now);
        }

        if ($isAdministrator && $user->hasPermission('users.view')) {
            $userRoleStats = User::query()
                ->select('role')
                ->selectRaw('COUNT(*) as total')
                ->selectRaw('SUM(CASE WHEN is_active = ? THEN 1 ELSE 0 END) as active_total', [true])
                ->groupBy('role')
                ->orderByDesc('total')
                ->get();
            $userRoleStatsByRole = $userRoleStats->keyBy('role');
            $roleTotal = fn (string $role): int => (int) ($userRoleStatsByRole->get($role)?->total ?? 0);
            $roleActiveTotal = fn (string $role): int => (int) ($userRoleStatsByRole->get($role)?->active_total ?? 0);
            $totalUsers = (int) $userRoleStats->sum(fn ($row): int => (int) $row->total);
            $activeUsers = (int) $userRoleStats->sum(fn ($row): int => (int) $row->active_total);

            $taxpayerCount = $canViewTaxpayers ? $roleTotal('contribuables') : null;
            $activeAgentCount = $canViewAgents ? $roleActiveTotal('agent_collecteur') : null;

            $activity = collect();

            if ($user->hasPermission('audit.view')) {
                $activity = AuditLog::query()
                    ->with('actor:id,nom,prenom,role')
                    ->latest()
                    ->limit(8)
                    ->get()
                    ->map(fn (AuditLog $log): array => [
                        'id' => 'audit-'.$log->id,
                        'action' => $log->action,
                        'description' => $log->description ?: $log->action,
                        'actor_name' => $log->actor
                            ? trim($log->actor->prenom.' '.$log->actor->nom)
                            : 'Système',
                        'actor_role' => $log->actor?->role ?? '',
                        'created_at' => $log->created_at?->toISOString(),
                    ]);
            }

            $loginActivity = collect($recentLogins)->map(fn (array $login): array => [
                'id' => 'login-'.$login['id'],
                'action' => 'Connexion',
                'description' => $login['user_name'].' s’est connecté à la plateforme.',
                'actor_name' => $login['user_name'],
                'actor_role' => $login['user_role'],
                'created_at' => $login['created_at'],
            ]);

            $adminDashboard = [
                'stats' => [
                    'total_users' => $totalUsers,
                    'active_users' => $activeUsers,
                    'taxpayers' => $roleTotal('contribuables'),
                    'collectors' => $roleTotal('agent_collecteur'),
                ],
                'role_distribution' => $userRoleStats
                    ->map(fn ($row): array => [
                        'role' => $row->role,
                        'total' => (int) $row->total,
                    ])
                    ->all(),
                'recent_activity' => $activity
                    ->concat($loginActivity)
                    ->sortByDesc('created_at')
                    ->take(8)
                    ->values()
                    ->all(),
                'alerts' => [
                    'disabled_accounts' => $totalUsers - $activeUsers,
                    'unusual_operations' => $user->hasPermission('controles.analyze')
                        ? Controle::query()->where('statut', 'anomalie')->count()
                        : null,
                ],
            ];
        } else {
            $taxpayerCount = $canViewTaxpayers
                ? User::query()->where('role', 'contribuables')->count()
                : null;
            $activeAgentCount = $canViewAgents
                ? User::query()
                    ->where('role', 'agent_collecteur')
                    ->where('is_active', true)
                    ->count()
                : null;
        }

        return response()->json([
            'stats' => [
                'taxpayers' => $taxpayerCount,
                'active_agents' => $activeAgentCount,
                'obligations' => $canViewObligations
                    ? $obligationCount
                    : null,
                'late_obligations' => $canViewObligations
                    ? $lateObligationCount
                    : null,
                'month_revenue' => $canViewPayments ? $monthRevenue : null,
                'month_cash_revenue' => $monthCashRevenue,
            ],
            'monthly_revenue' => $monthlyRevenue,
            'obligation_statuses' => $obligationStatuses,
            'recent_payments' => $recentPayments,
            'top_taxpayers' => $topTaxpayers,
            'recent_logins' => $recentLogins,
            'monthly_obligations' => $monthlyObligations,
            'admin_dashboard' => $adminDashboard,
            'collector_dashboard' => $collectorDashboard,
            'financial_dashboard' => $financialDashboard,
        ]);
    }

    private function financialDashboard(User $user, Carbon $now): array
    {
        $canViewPayments = $user->hasPermission('paiements.view');
        $canViewObligations = $user->hasPermission('obligations.view');
        $canViewExonerations = $user->hasPermission('exonerations.view');
        $canValidatePayments = $user->hasPermission('paiements.verify')
            || $user->hasPermission('transactions.verify');
        $canReviewTransactionAlerts = $user->hasPermission('transactions.anomalies');

        $paymentStats = $canViewPayments
            ? $this->paymentsFor($user)
                ->selectRaw('COUNT(CASE WHEN statut = ? THEN 1 END) as registered_payments', ['succes'])
                ->selectRaw('COUNT(CASE WHEN statut = ? THEN 1 END) as pending_payments', ['pending'])
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN statut = ? THEN montant ELSE 0 END), 0) as total_collected',
                    ['succes']
                )
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN statut = ? AND created_at >= ? THEN montant ELSE 0 END), 0) as daily_revenue',
                    ['succes', $now->copy()->startOfDay()]
                )
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN statut = ? AND created_at >= ? THEN montant ELSE 0 END), 0) as monthly_revenue',
                    ['succes', $now->copy()->startOfMonth()]
                )
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN statut = ? AND created_at >= ? THEN montant ELSE 0 END), 0) as annual_revenue',
                    ['succes', $now->copy()->startOfYear()]
                )
                ->first()
            : null;

        $outstandingObligations = Obligation::query()
            ->where('statut', '!=', 'annulee')
            ->whereRaw('montant_du > montant_paye + montant_exonere');
        $obligationStats = $canViewObligations
            ? (clone $outstandingObligations)
                ->selectRaw('COALESCE(SUM(montant_du - montant_paye - montant_exonere), 0) as total_unpaid')
                ->selectRaw(
                    'COALESCE(SUM(CASE WHEN date_echeance < ? THEN 1 ELSE 0 END), 0) as overdue_obligations',
                    [$now->toDateString()]
                )
                ->first()
            : null;

        $mapObligation = fn (Obligation $obligation): array => [
            'id' => $obligation->id,
            'taxpayer' => trim(
                ($obligation->contribuable?->nom ?? '')
                .' '
                .($obligation->contribuable?->prenom ?? '')
            ),
            'reference' => $obligation->contribuable?->contribuable?->reference,
            'tax' => $obligation->taxe?->libelle,
            'remaining_amount' => (float) $obligation->reste_a_payer,
            'due_date' => $obligation->date_echeance?->toDateString(),
            'status' => $obligation->date_echeance?->isBefore($now->copy()->startOfDay())
                ? 'en_retard'
                : ((float) $obligation->montant_paye > 0 ? 'partiellement_payee' : 'a_payer'),
        ];
        $obligationRelations = [
            'contribuable:id,nom,prenom',
            'contribuable.contribuable:id,user_id,reference',
            'taxe:id,libelle',
        ];
        $unpaidObligations = $canViewObligations
            ? (clone $outstandingObligations)
                ->with($obligationRelations)
                ->orderBy('date_echeance')
                ->limit(5)
                ->get()
                ->map($mapObligation)
                ->all()
            : [];
        $partialObligations = $canViewObligations
            ? (clone $outstandingObligations)
                ->with($obligationRelations)
                ->where('montant_paye', '>', 0)
                ->orderBy('date_echeance')
                ->limit(5)
                ->get()
                ->map($mapObligation)
                ->all()
            : [];

        $paymentBreakdown = $canViewPayments && $user->hasPermission('taxes.view')
            ? Paiement::query()
                ->join('obligations', 'paiements.obligation_id', '=', 'obligations.id')
                ->join('taxes', 'obligations.taxe_id', '=', 'taxes.id')
                ->where('paiements.statut', 'succes')
                ->select(['taxes.id', 'taxes.libelle', 'taxes.nature'])
                ->selectRaw('COUNT(paiements.id) as payments_count')
                ->selectRaw('SUM(paiements.montant) as total')
                ->groupBy('taxes.id', 'taxes.libelle', 'taxes.nature')
                ->orderByDesc('total')
                ->get()
                ->map(fn ($row): array => [
                    'tax' => $row->libelle,
                    'nature' => $row->nature,
                    'payments_count' => (int) $row->payments_count,
                    'total' => (float) $row->total,
                ])
                ->all()
            : [];

        $pendingPayments = $canValidatePayments
            ? Paiement::query()
                ->with([
                    'obligation.contribuable:id,nom,prenom',
                    'obligation.taxe:id,libelle',
                    'transaction:id,paiement_id,reference_externe,operateur,statut,callback_recu_at',
                ])
                ->where('statut', 'pending')
                ->latest()
                ->limit(5)
                ->get()
                ->map(fn (Paiement $payment): array => [
                    'id' => $payment->id,
                    'amount' => (float) $payment->montant,
                    'moyen' => $payment->moyen,
                    'taxpayer' => trim(
                        ($payment->obligation?->contribuable?->nom ?? '')
                        .' '
                        .($payment->obligation?->contribuable?->prenom ?? '')
                    ),
                    'tax' => $payment->obligation?->taxe?->libelle,
                    'reference' => $payment->transaction?->reference_externe
                        ?? $payment->virement_reference,
                    'operator' => $payment->transaction?->operateur,
                    'created_at' => $payment->created_at?->toISOString(),
                    'callback_received' => $payment->transaction?->callback_recu_at !== null,
                    'virement_montant' => $payment->virement_montant === null
                        ? null
                        : (float) $payment->virement_montant,
                    'virement_reference' => $payment->virement_reference,
                    'virement_effectue_at' => $payment->virement_effectue_at?->toISOString(),
                ])
                ->all()
            : [];

        $registeredExonerations = Exoneration::query()
            ->whereNotNull('date_inscription_comptable');
        $exonerationStats = $canViewExonerations
            ? (clone $registeredExonerations)
                ->selectRaw('COUNT(*) as total')
                ->selectRaw('COALESCE(SUM(montant_exonere), 0) as total_amount')
                ->first()
            : null;
        $recentExonerations = $canViewExonerations
            ? (clone $registeredExonerations)
                ->with([
                    'obligation.contribuable:id,nom,prenom',
                    'obligation.taxe:id,libelle',
                ])
                ->latest('date_inscription_comptable')
                ->limit(5)
                ->get()
                ->map(fn (Exoneration $exoneration): array => [
                    'id' => $exoneration->id,
                    'taxpayer' => trim(
                        ($exoneration->obligation?->contribuable?->nom ?? '')
                        .' '
                        .($exoneration->obligation?->contribuable?->prenom ?? '')
                    ),
                    'tax' => $exoneration->obligation?->taxe?->libelle,
                    'amount' => (float) $exoneration->montant_exonere,
                    'registered_at' => $exoneration->date_inscription_comptable?->toISOString(),
                ])
                ->all()
            : [];

        $duplicateReferences = $canReviewTransactionAlerts
            ? DB::query()
                ->fromSub(
                    DB::table('transactions')
                        ->select('reference_externe')
                        ->whereNotNull('reference_externe')
                        ->groupBy('reference_externe')
                        ->havingRaw('COUNT(*) > 1'),
                    'duplicate_references'
                )
                ->count()
            : null;

        return [
            'stats' => [
                'total_collected' => $paymentStats === null ? null : (float) $paymentStats->total_collected,
                'total_unpaid' => $obligationStats === null ? null : (float) $obligationStats->total_unpaid,
                'registered_payments' => $paymentStats === null ? null : (int) $paymentStats->registered_payments,
                'overdue_obligations' => $obligationStats === null ? null : (int) $obligationStats->overdue_obligations,
            ],
            'revenue_periods' => [
                'daily' => $paymentStats === null ? null : (float) $paymentStats->daily_revenue,
                'monthly' => $paymentStats === null ? null : (float) $paymentStats->monthly_revenue,
                'annual' => $paymentStats === null ? null : (float) $paymentStats->annual_revenue,
            ],
            'payment_breakdown' => $paymentBreakdown,
            'pending_payments' => $pendingPayments,
            'unpaid_obligations' => $unpaidObligations,
            'partial_obligations' => $partialObligations,
            'exonerations' => [
                'total' => $exonerationStats === null ? null : (int) $exonerationStats->total,
                'total_amount' => $exonerationStats === null ? null : (float) $exonerationStats->total_amount,
                'recent' => $recentExonerations,
            ],
            'alerts' => [
                'unconfirmed_payments' => $paymentStats === null ? null : (int) $paymentStats->pending_payments,
                'duplicate_references' => $duplicateReferences,
            ],
        ];
    }

    private function paymentsFor(User $user): Builder
    {
        return Paiement::query()
            ->when(
                $user->role === 'agent_collecteur',
                fn (Builder $query) => $query->where('initiateur_id', $user->id)
            )
            ->when(
                $user->role === 'contribuables',
                fn (Builder $query) => $query->whereHas(
                    'obligation',
                    fn (Builder $obligations) => $obligations
                        ->where('contribuable_id', $user->id)
                )
            );
    }

    private function obligationsFor(User $user): Builder
    {
        $query = Obligation::query();

        if ($user->role === 'contribuables') {
            return $query->where('contribuable_id', $user->id);
        }

        if ($user->role === 'agent_collecteur') {
            $zoneIds = $user->agent?->zonesAssignees()->pluck('zones.id') ?? collect();

            return $query->whereHas(
                'contribuable.contribuable',
                fn (Builder $profile) => $profile->whereIn('zone_id', $zoneIds)
            );
        }

        return $query;
    }
}
