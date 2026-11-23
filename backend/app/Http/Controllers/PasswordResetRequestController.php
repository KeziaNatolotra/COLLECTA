<?php

namespace App\Http\Controllers;

use App\Models\PasswordResetRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;

class PasswordResetRequestController extends Controller
{
    public function index(): JsonResponse
    {
        $requests = PasswordResetRequest::query()
            ->with([
                'user:id,nom,prenom,email',
                'reviewer:id,nom,prenom',
            ])
            ->orderByRaw('CASE WHEN status = ? THEN 0 ELSE 1 END', ['pending'])
            ->latest()
            ->paginate(20);

        return response()->json($requests);
    }

    public function approve(Request $request, PasswordResetRequest $passwordResetRequest): JsonResponse
    {
        $approvedRequest = DB::transaction(function () use ($request, $passwordResetRequest): ?PasswordResetRequest {
            $lockedRequest = PasswordResetRequest::query()
                ->with('user')
                ->lockForUpdate()
                ->findOrFail($passwordResetRequest->getKey());

            if ($lockedRequest->status !== 'pending') {
                return null;
            }

            $status = Password::sendResetLink([
                'email' => $lockedRequest->user->email,
            ]);

            if ($status !== Password::RESET_LINK_SENT) {
                throw ValidationException::withMessages([
                    'email' => [__($status)],
                ]);
            }

            $lockedRequest->update([
                'status' => 'approved',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            return $lockedRequest->fresh()->load([
                'user:id,nom,prenom,email',
                'reviewer:id,nom,prenom',
            ]);
        });

        if (! $approvedRequest) {
            return response()->json([
                'message' => __('Cette demande n’est plus en attente.'),
            ], 409);
        }

        return response()->json([
            'message' => __('Demande approuvée. Le lien de réinitialisation a été envoyé.'),
            'request' => $approvedRequest,
        ]);
    }

    public function reject(Request $request, PasswordResetRequest $passwordResetRequest): JsonResponse
    {
        $rejectedRequest = DB::transaction(function () use ($request, $passwordResetRequest): ?PasswordResetRequest {
            $lockedRequest = PasswordResetRequest::query()
                ->lockForUpdate()
                ->findOrFail($passwordResetRequest->getKey());

            if ($lockedRequest->status !== 'pending') {
                return null;
            }

            $lockedRequest->update([
                'status' => 'rejected',
                'reviewed_by' => $request->user()->id,
                'reviewed_at' => now(),
            ]);

            return $lockedRequest->fresh()->load([
                'user:id,nom,prenom,email',
                'reviewer:id,nom,prenom',
            ]);
        });

        if (! $rejectedRequest) {
            return response()->json([
                'message' => __('Cette demande n’est plus en attente.'),
            ], 409);
        }

        return response()->json([
            'message' => __('La demande de réinitialisation a été refusée.'),
            'request' => $rejectedRequest,
        ]);
    }
}
