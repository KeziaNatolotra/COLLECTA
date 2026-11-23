<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\PasswordResetRequest;
use App\Models\User;
use App\Notifications\PasswordResetRequestAdminNotification;
use Illuminate\Auth\Events\PasswordReset;
use Illuminate\Auth\Events\Verified;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password as PasswordRule;
use Illuminate\Validation\ValidationException;

class ApiAuthActionController extends Controller
{
    public function sendPasswordResetLink(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        $user = User::query()->where('email', $validated['email'])->first();

        if ($user) {
            $passwordResetRequest = DB::transaction(function () use ($user): PasswordResetRequest {
                $lockedUser = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->getKey());

                $pendingRequest = PasswordResetRequest::query()
                    ->where('user_id', $lockedUser->getKey())
                    ->where('status', 'pending')
                    ->lockForUpdate()
                    ->first();

                if ($pendingRequest) {
                    $pendingRequest->forceFill([
                        'created_at' => now(),
                        'updated_at' => now(),
                    ])->save();

                    return $pendingRequest;
                }

                return PasswordResetRequest::query()->create([
                    'user_id' => $lockedUser->getKey(),
                ]);
            });

            $administrators = User::query()
                ->where('role', 'administrateur')
                ->where('is_active', true)
                ->get();

            if ($administrators->isEmpty()) {
                Log::warning('A password reset request has no active administrator recipient.', [
                    'password_reset_request_id' => $passwordResetRequest->id,
                ]);
            } else {
                Notification::send(
                    $administrators,
                    new PasswordResetRequestAdminNotification($passwordResetRequest->load('user')),
                );
            }
        }

        return response()->json([
            'message' => __('Si le compte existe, la demande a été transmise à l’administrateur pour validation.'),
        ]);
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $user = User::query()->where('email', $validated['email'])->first();
        $latestRequestStatus = $user
            ? PasswordResetRequest::query()
                ->where('user_id', $user->getKey())
                ->orderByDesc('created_at')
                ->orderByDesc('id')
                ->value('status')
            : null;

        if ($latestRequestStatus !== 'approved') {
            throw ValidationException::withMessages([
                'email' => [__('passwords.token')],
            ]);
        }

        $status = Password::reset(
            $validated,
            function (User $user, string $password): void {
                $user->forceFill([
                    'password' => Hash::make($password),
                    'remember_token' => Str::random(60),
                ])->save();

                event(new PasswordReset($user));
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages([
                'email' => [__($status)],
            ]);
        }

        return response()->json([
            'message' => __('Le mot de passe a été réinitialisé.'),
        ]);
    }

    public function sendVerificationLink(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->hasVerifiedEmail()) {
            return response()->json([
                'message' => __('Cette adresse e-mail est déjà vérifiée.'),
            ]);
        }

        $user->sendEmailVerificationNotification();

        return response()->json([
            'message' => __('Un lien de vérification a été envoyé.'),
        ]);
    }

    public function verifyEmail(Request $request, int $id, string $hash): RedirectResponse
    {
        $user = User::query()->findOrFail($id);

        abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);

        if (! $user->hasVerifiedEmail() && $user->markEmailAsVerified()) {
            event(new Verified($user));
        }

        return redirect()->away(rtrim(config('app.frontend_url'), '/').'/verify-account?verified=1');
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', PasswordRule::defaults()],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return response()->json([
            'message' => __('Le mot de passe a été modifié.'),
        ]);
    }
}
