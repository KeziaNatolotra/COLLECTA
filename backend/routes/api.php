<?php

use App\Http\Controllers\AffectationController;
use App\Http\Controllers\AgentController;
use App\Http\Controllers\AuditLogController;
use App\Http\Controllers\Auth\ApiAuthActionController;
use App\Http\Controllers\Auth\AuthenticatedSessionController;
use App\Http\Controllers\Auth\MobileAuthController;
use App\Http\Controllers\CommuneController;
use App\Http\Controllers\ContribuableController;
use App\Http\Controllers\ContribuableTypeController;
use App\Http\Controllers\ControleController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\EmplacementController;
use App\Http\Controllers\ExonerationController;
use App\Http\Controllers\FokontanyController;
use App\Http\Controllers\MarcheController;
use App\Http\Controllers\MockMobileMoneyController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ObligationController;
use App\Http\Controllers\PaiementController;
use App\Http\Controllers\PasswordResetRequestController;
use App\Http\Controllers\PeriodiciteController;
use App\Http\Controllers\PermissionController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\QrCodeController;
use App\Http\Controllers\ReferenceController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\TaxeController;
use App\Http\Controllers\TransactionController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ZoneController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| TEST
|--------------------------------------------------------------------------
*/

Route::get('/test', function () {
    return response()->json([
        'message' => 'API fonctionne',
    ]);
});

/*
|--------------------------------------------------------------------------
| RÉFÉRENTIELS PUBLICS
|--------------------------------------------------------------------------
*/

Route::get('/fokontany', [
    ReferenceController::class,
    'fokontany',
]);

Route::get('/zones', [
    ReferenceController::class,
    'zones',
]);

Route::get('/marches', [
    ReferenceController::class,
    'marches',
]);
Route::get('/commune', [CommuneController::class, 'show']);
Route::post('/commune', [CommuneController::class, 'store'])
    ->middleware(['auth:sanctum', 'active', 'administrateur']);
Route::put('/commune', [CommuneController::class, 'update'])
    ->middleware(['auth:sanctum', 'active', 'administrateur']);
Route::get('/contribuables-types', [
    ReferenceController::class,
    'contribuablesTypes',
]);
/*
|--------------------------------------------------------------------------
| AUTHENTIFICATION
|--------------------------------------------------------------------------
*/

Route::post('/login', [
    AuthenticatedSessionController::class,
    'store',
]);
Route::post('/mobile/login', [MobileAuthController::class, 'store']);
Route::post('/forgot-password', [ApiAuthActionController::class, 'sendPasswordResetLink'])
    ->middleware('throttle:6,1');
Route::post('/reset-password', [ApiAuthActionController::class, 'resetPassword'])
    ->middleware('throttle:6,1');
Route::get('/email/verify/{id}/{hash}', [ApiAuthActionController::class, 'verifyEmail'])
    ->middleware('signed')
    ->name('verification.verify');

/*
|--------------------------------------------------------------------------
| ROUTES AUTHENTIFIÉES
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'active'])->group(function () {

    Route::get('/dashboard/overview', DashboardController::class);

    /*
    |--------------------------------------------------------------------------
    | PROFIL CONTRIBUABLE CONNECTÉ
    |--------------------------------------------------------------------------
    */

    Route::get('/me/contribuable', [
        ContribuableController::class,
        'myProfile',
    ]);

    Route::put('/me/contribuable', [
        ContribuableController::class,
        'updateMyProfile',
    ]);

    /*
    |--------------------------------------------------------------------------
    | UTILISATEUR CONNECTÉ
    |--------------------------------------------------------------------------
    */

    Route::get('/user', function (Request $request) {

        $user = $request->user()->load('contribuable');

        $permissions = DB::table('role_permissions')
            ->join(
                'roles',
                'roles.id',
                '=',
                'role_permissions.role_id'
            )
            ->join(
                'permissions',
                'permissions.id',
                '=',
                'role_permissions.permission_id'
            )
            ->where('roles.nom', $user->role)
            ->where('roles.is_active', true)
            ->where('permissions.is_active', true)
            ->pluck('permissions.nom')
            ->values()
            ->toArray();

        return response()->json([
            'user' => $user,
            'permissions' => $permissions,
        ]);
    });

    /*
    |--------------------------------------------------------------------------
    | DÉCONNEXION
    |--------------------------------------------------------------------------
    */

    Route::post('/logout', [
        AuthenticatedSessionController::class,
        'destroy',
    ]);
    Route::post('/mobile/logout', [MobileAuthController::class, 'destroy']);
    Route::post('/email/verification-notification', [ApiAuthActionController::class, 'sendVerificationLink'])
        ->middleware('throttle:6,1');
    Route::put('/change-password', [ApiAuthActionController::class, 'updatePassword']);

    /*
    |--------------------------------------------------------------------------
    | ADMINISTRATION
    |--------------------------------------------------------------------------
    */

    Route::middleware('administrateur')->group(function () {

        Route::get('/password-reset-requests', [PasswordResetRequestController::class, 'index']);
        Route::post('/password-reset-requests/{passwordResetRequest}/approve', [
            PasswordResetRequestController::class,
            'approve',
        ]);
        Route::post('/password-reset-requests/{passwordResetRequest}/reject', [
            PasswordResetRequestController::class,
            'reject',
        ]);

        Route::get('/users', [
            UserController::class,
            'index',
        ]);

        Route::post('/users', [
            UserController::class,
            'store',
        ]);

        Route::get('/users/{user}', [
            UserController::class,
            'show',
        ]);

        Route::put('/users/{user}', [
            UserController::class,
            'update',
        ]);

        Route::get('/users/{user}/permissions', [
            UserController::class,
            'permissions',
        ]);

        Route::patch('/users/{user}/toggle-status', [
            UserController::class,
            'toggleStatus',
        ]);

        Route::get('/roles', [
            RoleController::class,
            'index',
        ]);

        Route::post('/roles', [
            RoleController::class,
            'store',
        ]);

        Route::get('/roles/{role}', [
            RoleController::class,
            'show',
        ]);

        Route::put('/roles/{role}', [
            RoleController::class,
            'update',
        ]);

        Route::delete('/roles/{role}', [
            RoleController::class,
            'destroy',
        ]);

        Route::get('/roles/{role}/permissions', [
            RoleController::class,
            'permissions',
        ]);

        Route::put('/roles/{role}/permissions', [
            RoleController::class,
            'syncPermissions',
        ]);
        /*
        |--------------------------------------------------------------------------
        | RÉFÉRENTIELS - ADMINISTRATION
        |--------------------------------------------------------------------------
        */

        Route::apiResource('fokontany', FokontanyController::class)
            ->except(['index']);

        Route::apiResource(
            'contribuables-types',
            ContribuableTypeController::class
        )->except(['index', 'store']);
    });

    Route::post('/zones', [ZoneController::class, 'store'])
        ->middleware('permission:zones.create');
    Route::get('/zones/{id}', [ZoneController::class, 'show'])
        ->middleware('permission:zones.view');
    Route::put('/zones/{id}', [ZoneController::class, 'update'])
        ->middleware('permission:zones.edit');
    Route::patch('/zones/{id}', [ZoneController::class, 'update'])
        ->middleware('permission:zones.edit');
    Route::delete('/zones/{id}', [ZoneController::class, 'destroy'])
        ->middleware('permission:zones.deactivate');

    Route::post('/marches', [MarcheController::class, 'store'])
        ->middleware('permission:marches.create');
    Route::get('/marches/{id}', [MarcheController::class, 'show'])
        ->middleware('permission:marches.view');
    Route::put('/marches/{id}', [MarcheController::class, 'update'])
        ->middleware('permission:marches.edit');
    Route::patch('/marches/{id}', [MarcheController::class, 'update'])
        ->middleware('permission:marches.edit');
    Route::delete('/marches/{id}', [MarcheController::class, 'destroy'])
        ->middleware('permission:marches.deactivate');

    /*
    |--------------------------------------------------------------------------
    | CONTRIBUABLES
    |--------------------------------------------------------------------------
    */

    Route::get('/contribuables', [
        ContribuableController::class,
        'index',
    ]);

    Route::post('/contribuables', [
        ContribuableController::class,
        'store',
    ])->middleware('permission:contribuables.create');

    Route::get('/contribuables/{id}', [
        ContribuableController::class,
        'show',
    ]);

    Route::put('/contribuables/{id}', [
        ContribuableController::class,
        'update',
    ]);

    Route::get('/contribuable-change-requests', [
        ContribuableController::class,
        'pendingChangeRequests',
    ]);

    Route::post('/contribuable-change-requests/{id}/approve', [
        ContribuableController::class,
        'approveChangeRequest',
    ]);

    Route::post('/contribuable-change-requests/{id}/reject', [
        ContribuableController::class,
        'rejectChangeRequest',
    ]);

    Route::patch('/contribuables/{id}/toggle-status', [
        ContribuableController::class,
        'toggleStatus',
    ])->middleware('permission:contribuables.deactivate');

    Route::put('/contribuables/{id}/account', [
        ContribuableController::class,
        'updateAccount',
    ])->middleware('permission:contribuables.edit');

    // Types de contribuables
    Route::get('/contribuable-types', [ContribuableTypeController::class, 'index'])
        ->middleware('permission:types_contribuables.view');
    Route::post('/contribuables-types', [ContribuableTypeController::class, 'store'])
        ->middleware('permission:types_contribuables.create');
});

Route::middleware(['auth:sanctum', 'active'])->group(function () {

    // Taxes
    Route::get('/taxes', [TaxeController::class, 'index'])
        ->middleware('permission:taxes.view');

    Route::post('/taxes', [TaxeController::class, 'store'])
        ->middleware('permission:taxes.create');

    Route::get('/taxes/{taxe}', [TaxeController::class, 'show'])
        ->middleware('permission:taxes.view');

    Route::get('/taxes/{taxe}/history', [TaxeController::class, 'history'])
        ->middleware('permission:taxes.view');

    Route::get('/permissions', [PermissionController::class, 'index'])
        ->middleware('permission:permissions.view');
    Route::get('/permissions/{permission}', [PermissionController::class, 'show'])
        ->middleware('permission:permissions.view');
    Route::post('/permissions', [PermissionController::class, 'store'])
        ->middleware(['administrateur', 'permission:permissions.manage']);
    Route::put('/permissions/{permission}', [PermissionController::class, 'update'])
        ->middleware(['administrateur', 'permission:permissions.manage']);

    Route::get('/emplacements', [EmplacementController::class, 'index'])
        ->middleware('permission:emplacements.view');
    Route::post('/emplacements', [EmplacementController::class, 'store'])
        ->middleware('permission:emplacements.create');
    Route::get('/emplacements/{emplacement}', [EmplacementController::class, 'show'])
        ->middleware('permission:emplacements.view');
    Route::put('/emplacements/{emplacement}', [EmplacementController::class, 'update'])
        ->middleware('permission:emplacements.edit');
    Route::patch('/emplacements/{emplacement}/deactivate', [EmplacementController::class, 'deactivate'])
        ->middleware('permission:emplacements.deactivate');

    Route::put('/taxes/{taxe}', [TaxeController::class, 'update'])
        ->middleware('permission:taxes.edit');

    Route::patch('/taxes/{taxe}/activate', [TaxeController::class, 'activate'])
        ->middleware('permission:taxes.activate');

    Route::patch('/taxes/{taxe}/deactivate', [TaxeController::class, 'deactivate'])
        ->middleware('permission:taxes.deactivate');
    Route::delete('/taxes/{taxe}', [TaxeController::class, 'destroy'])
        ->middleware('permission:taxes.delete');

    // Périodicités
    Route::get('/periodicites', [PeriodiciteController::class, 'index'])
        ->middleware('permission:periodicites.view');

    Route::post('/periodicites', [PeriodiciteController::class, 'store'])
        ->middleware('permission:periodicites.create');

    Route::get('/periodicites/{periodicite}', [PeriodiciteController::class, 'show'])
        ->middleware('permission:periodicites.view');

    Route::put('/periodicites/{periodicite}', [PeriodiciteController::class, 'update'])
        ->middleware('permission:periodicites.edit');

    Route::patch('/periodicites/{periodicite}/activate', [PeriodiciteController::class, 'activate'])
        ->middleware('permission:periodicites.activate');

    Route::patch('/periodicites/{periodicite}/deactivate', [PeriodiciteController::class, 'deactivate'])
        ->middleware('permission:periodicites.deactivate');

    // Affectations
    Route::get('/affectations', [AffectationController::class, 'index'])
        ->middleware('permission:affectations.view');

    Route::post('/affectations', [AffectationController::class, 'store'])
        ->middleware('permission:affectations.create');

    Route::get('/affectations/{affectation}', [AffectationController::class, 'show'])
        ->middleware('permission:affectations.view');

    Route::patch('/affectations/{affectation}/deactivate', [AffectationController::class, 'deactivate'])
        ->middleware('permission:affectations.create');
    Route::delete('/affectations/{affectation}', [AffectationController::class, 'destroy'])
        ->middleware('permission:affectations.deactivate');
    // Obligations
    Route::get('/obligations', [ObligationController::class, 'index'])
        ->middleware('permission:obligations.view');

    Route::get('/exonerations', [ExonerationController::class, 'index'])
        ->middleware('permission:exonerations.view');
    Route::get('/exonerations/{exoneration}/document', [ExonerationController::class, 'viewDocument'])
        ->middleware('permission:exonerations.view');
    Route::post('/exonerations/{exoneration}/document', [ExonerationController::class, 'generateDocument'])
        ->middleware('permission:exonerations.view');
    Route::get('/exonerations/{exoneration}/document/download', [ExonerationController::class, 'downloadDocument'])
        ->middleware('permission:exonerations.view');
    Route::post('/exonerations', [ExonerationController::class, 'store'])
        ->middleware('permission:exonerations.request');
    Route::post('/exonerations/{exoneration}/approve', [ExonerationController::class, 'approve'])
        ->middleware('permission:exonerations.review');
    Route::post('/exonerations/{exoneration}/reject', [ExonerationController::class, 'reject'])
        ->middleware('permission:exonerations.review');
    Route::post('/exonerations/{exoneration}/register-in-ledger', [ExonerationController::class, 'registerInLedger'])
        ->middleware('permission:exonerations.post');

    Route::post('/obligations', [ObligationController::class, 'store'])
        ->middleware('permission:obligations.generate');

    Route::get('/obligations/{obligation}', [ObligationController::class, 'show'])
        ->middleware('permission:obligations.view');

    Route::patch('/obligations/{obligation}/cancel', [ObligationController::class, 'cancel'])
        ->middleware('permission:obligations.cancel');

    // QR Codes
    Route::get('/qr-codes', [QrCodeController::class, 'index'])
        ->middleware('permission:qr.view');

    Route::post('/qr-codes', [QrCodeController::class, 'store'])
        ->middleware('permission:qr.generate');

    Route::patch('/qr-codes/{qrCode}/deactivate', [QrCodeController::class, 'deactivate'])
        ->middleware('permission:qr.deactivate');

    Route::get('/qr-codes-verifier/{code}', [QrCodeController::class, 'verifier'])
        ->middleware('permission:qr.verify');

    Route::post('/obligations/generate', [ObligationController::class, 'generate'])
        ->middleware('permission:obligations.generate');

    Route::get('/agents', [AgentController::class, 'index'])
        ->middleware('permission:agents.view');
    Route::post('/agents', [AgentController::class, 'store'])
        ->middleware('permission:agents.create');
    Route::get('/agents/{agent}/zones', [AgentController::class, 'zones'])
        ->middleware('permission:agents.view');
    Route::put('/agents/{agent}/zones', [AgentController::class, 'syncZones'])
        ->middleware('permission:agents.assign_zone');
    Route::get('/agents/{agent}/activity', [AgentController::class, 'activity'])
        ->middleware('permission:agents.view');
    Route::get('/agents/{agent}', [AgentController::class, 'show'])
        ->middleware('permission:agents.view');
    Route::put('/agents/{agent}', [AgentController::class, 'update'])
        ->middleware('permission:agents.edit');

    Route::get('/controles/anomalies', [ControleController::class, 'anomalies'])
        ->middleware('permission:controles.analyze');
    Route::get('/controles', [ControleController::class, 'index'])
        ->middleware('permission:controles.view');
    Route::post('/controles', [ControleController::class, 'store'])
        ->middleware('permission:controles.register');
    Route::get('/controles/{controle}', [ControleController::class, 'show'])
        ->middleware('permission:controles.view');

    Route::get('/sync/cache', [ControleController::class, 'cache'])
        ->middleware('permission:offline.sync');
    Route::get('/mobile/donnees-hors-ligne', [ControleController::class, 'mobileOfflineData'])
        ->middleware('permission:offline.sync');
    Route::post('/sync', [ControleController::class, 'sync'])
        ->middleware('permission:offline.sync');
    Route::get('/sync/history', [ControleController::class, 'history'])
        ->middleware('permission:offline.sync');

    Route::get('/profile', [ProfileController::class, 'show'])
        ->middleware('permission:profile.view');
    Route::put('/profile', [ProfileController::class, 'update'])
        ->middleware('permission:profile.edit');

    Route::get('/notifications/settings', [NotificationController::class, 'settings'])
        ->middleware('permission:notifications.configure');
    Route::put('/notifications/settings', [NotificationController::class, 'updateSettings'])
        ->middleware('permission:notifications.configure');
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount'])
        ->middleware('permission:notifications.view');
    Route::patch('/notifications/read-all', [NotificationController::class, 'markAllRead'])
        ->middleware('permission:notifications.view');
    Route::get('/notifications', [NotificationController::class, 'index'])
        ->middleware('permission:notifications.view');
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markRead'])
        ->middleware('permission:notifications.view');

    Route::get('/audit', [AuditLogController::class, 'index'])
        ->middleware('permission:audit.view');
    Route::get('/audit/{auditLog}', [AuditLogController::class, 'show'])
        ->middleware('permission:audit.view');

    Route::get('/reports', [ReportController::class, 'index'])
        ->middleware('permission:rapports.view');
    Route::get('/reports/{report}/export', [ReportController::class, 'export'])
        ->middleware('permission:rapports.export');
    Route::get('/reports/{report}', [ReportController::class, 'show'])
        ->middleware('permission:rapports.view');

    Route::get('/transactions', [TransactionController::class, 'index'])
        ->middleware('permission:transactions.view');

    Route::get('/paiements', [PaiementController::class, 'index'])
        ->middleware('permission:paiements.view');
    Route::get('/collectes/obligations', [PaiementController::class, 'collectableObligations'])
        ->middleware('permission:collectes.view');
    Route::post('/collectes/paiements', [PaiementController::class, 'collectCash'])
        ->middleware('permission:collectes.register');
    Route::post('/collectes/paiements/{paiement}/virement', [PaiementController::class, 'recordCashTransfer'])
        ->middleware('permission:collectes.register');
    Route::post('/paiements', [PaiementController::class, 'store'])
        ->middleware('permission:paiements.initiate');
    Route::get('/paiements/{paiement}/virement/justificatif', [PaiementController::class, 'downloadCashTransferProof'])
        ->middleware('permission:paiements.view');
    Route::get('/paiements/{paiement}', [PaiementController::class, 'show'])
        ->middleware('permission:paiements.view');
    Route::get('/paiements/{paiement}/verify', [PaiementController::class, 'verify'])
        ->middleware('permission:paiements.verify');
    Route::post('/paiements/{paiement}/approve-cash', [PaiementController::class, 'approveCash'])
        ->middleware('permission:paiements.verify');
    Route::post('/paiements/{paiement}/reject-cash', [PaiementController::class, 'rejectCash'])
        ->middleware('permission:paiements.verify');
    Route::post('/mock-mobile-money/{referenceExterne}/simulate', [MockMobileMoneyController::class, 'callback'])
        ->middleware('permission:paiements.initiate');
    Route::post('/mock-mobile-money/{referenceExterne}/cancel', [MockMobileMoneyController::class, 'cancel'])
        ->middleware('permission:paiements.initiate');

});
