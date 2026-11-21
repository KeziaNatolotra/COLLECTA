<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class AdminMiddleware
{
    public function handle(Request $request, Closure $next): Response
    {
        if (
            !$request->user()
            || !$request->user()->is_active
            || $request->user()->role !== 'administrateur'
            || !DB::table('roles')
                ->where('nom', 'administrateur')
                ->where('is_active', true)
                ->exists()
        ) {
            return response()->json([
                'message' => 'Accès réservé aux administrateurs.',
            ], 403);
        }

        return $next($request);
    }
}