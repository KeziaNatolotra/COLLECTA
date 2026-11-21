<?php

use App\Http\Middleware\AdminMiddleware;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\PermissionMiddleware;
use App\Http\Middleware\SetAppLocale;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )

    ->withMiddleware(function (Middleware $middleware) {

        /*
        |--------------------------------------------------------------------------
        | Sanctum pour le frontend React
        |--------------------------------------------------------------------------
        */
        $middleware->statefulApi();
        $middleware->append(SetAppLocale::class);

        /*
        |--------------------------------------------------------------------------
        | Gestion des utilisateurs non authentifiés
        |--------------------------------------------------------------------------
        |
        | Une requête API ne doit pas être redirigée vers /login.
        | Elle doit recevoir une réponse JSON.
        |
        */
        $middleware->redirectGuestsTo(function (Request $request) {
            if ($request->is('api/*')) {
                return null;
            }

            return '/login';
        });

        /*
        |--------------------------------------------------------------------------
        | Alias des middlewares
        |--------------------------------------------------------------------------
        */
        $middleware->alias([
            'administrateur' => AdminMiddleware::class,
            'active' => EnsureUserIsActive::class,
            'permission' => PermissionMiddleware::class,
        ]);
    })

    ->withExceptions(function (Exceptions $exceptions) {

        /*
        |--------------------------------------------------------------------------
        | Les routes API retournent toujours du JSON
        |--------------------------------------------------------------------------
        */
        $exceptions->shouldRenderJsonWhen(function (
            Request $request,
            Throwable $e
        ) {
            return $request->is('api/*')
                || $request->expectsJson();
        });
    })

    ->create();
