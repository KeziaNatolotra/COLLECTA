<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Support\ApiPagination;

class AuditLogController extends Controller
{
    public function index()
    {
        return response()->json(
            AuditLog::query()
                ->with('actor:id,nom,prenom,email')
                ->orderByDesc('created_at')
                ->simplePaginate(ApiPagination::PER_PAGE)
        );
    }

    public function show(AuditLog $auditLog)
    {
        return response()->json(
            $auditLog->load('actor:id,nom,prenom,email')
        );
    }
}
