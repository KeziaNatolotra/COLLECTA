<?php

namespace App\Http\Controllers\Auth;

use App\Actions\NotifyAdministratorsOfLogin;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(
        LoginRequest $request,
        NotifyAdministratorsOfLogin $notifyAdministratorsOfLogin
    ): JsonResponse {
        $request->authenticate();

        $request->session()->regenerate();

        $user = $request->user();
        $notifyAdministratorsOfLogin->notify($user);

        return response()->json([
            'message' => __('Connexion réussie'),
            'user' => $user,
        ]);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->json([
            'message' => __('Déconnexion réussie'),
        ]);
    }
}
