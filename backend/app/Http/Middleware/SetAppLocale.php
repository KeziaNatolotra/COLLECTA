<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

class SetAppLocale
{
    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $requestedLanguage = $request->header('X-App-Language');

        if (! in_array($requestedLanguage, ['mg', 'fr'], true)) {
            $requestedLanguage = collect(explode(',', (string) $request->header('Accept-Language')))
                ->map(fn (string $language): string => strtolower(substr(trim($language), 0, 2)))
                ->first(fn (string $language): bool => in_array($language, ['mg', 'fr'], true));
        }

        $previousLocale = App::getLocale();
        App::setLocale($requestedLanguage ?? config('app.locale', 'mg'));

        try {
            return $next($request);
        } finally {
            App::setLocale($previousLocale);
        }
    }
}
