<?php

namespace App\Support;

use Illuminate\Contracts\Pagination\Paginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\Request;

final class ApiPagination
{
    public const PER_PAGE = 25;

    public static function forRequest(Builder $query, Request $request): Collection|Paginator
    {
        if (! $request->filled('page')) {
            return $query->get();
        }

        $request->validate([
            'page' => ['required', 'integer', 'min:1'],
        ]);

        return $query->simplePaginate(self::PER_PAGE);
    }

    public static function items(Collection|Paginator $results): Collection|array
    {
        return $results instanceof Paginator ? $results->items() : $results;
    }

    public static function metadata(Collection|Paginator $results): ?array
    {
        if (! $results instanceof Paginator) {
            return null;
        }

        return [
            'current_page' => $results->currentPage(),
            'per_page' => $results->perPage(),
            'has_more_pages' => $results->hasMorePages(),
        ];
    }
}
