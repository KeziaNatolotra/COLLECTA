<?php

namespace App\Http\Controllers\Auth;

use App\Actions\NotifyAdministratorsOfLogin;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class MobileAuthController extends Controller
{
    public function store(
        LoginRequest $request,
        NotifyAdministratorsOfLogin $notifyAdministratorsOfLogin
    ): JsonResponse {
        $request->ensureIsNotRateLimited();
        $credentials = $request->validated();

        $user = User::query()
            ->where('email', $credentials['email'])
            ->first();

        if (! $user || ! $user->is_active || ! Hash::check($credentials['password'], $user->password)) {
            RateLimiter::hit($request->throttleKey());

            throw ValidationException::withMessages([
                'email' => [__('Identifiants invalides ou compte inactif.')],
            ]);
        }

        abort_unless(in_array($user->role, ['contribuables', 'agent_collecteur'], true), 403);

        RateLimiter::clear($request->throttleKey());

        $user->load(['contribuable', 'agent.zonesAssignees']);

        $permissions = DB::table('role_permissions')
            ->join('roles', 'roles.id', '=', 'role_permissions.role_id')
            ->join('permissions', 'permissions.id', '=', 'role_permissions.permission_id')
            ->where('roles.nom', $user->role)
            ->where('roles.is_active', true)
            ->where('permissions.is_active', true)
            ->pluck('permissions.nom')
            ->values()
            ->all();

        $token = $user->createToken('mobile')->plainTextToken;
        $notifyAdministratorsOfLogin->notify($user);

        return response()->json([
            'token' => $token,
            'user' => $user,
            'permissions' => $permissions,
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $token = $request->user()->currentAccessToken();

        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        return response()->json([
            'message' => __('Déconnexion réussie'),
        ]);
    }
}
