<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\ContribuableChangeRequest;
use App\Models\User;
use App\Notifications\ContribuableChangeNotification;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class ProfileController extends Controller
{
    public function show(Request $request)
    {
        return response()->json([
            'user' => $request->user()
                ->load('contribuable.contribuableType', 'contribuable.fokontany', 'contribuable.zone', 'contribuable.marche')
                ->makeHidden(['password', 'remember_token']),
        ]);
    }

    public function update(Request $request)
    {
        $user = $request->user();
        $validated = $request->validate([
            'nom' => ['sometimes', 'required', 'string', 'max:255'],
            'prenom' => ['nullable', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        if ($user->role === 'contribuables') {
            if (! $user->contribuable) {
                return response()->json([
                    'message' => __('Votre dossier doit être créé par le responsable de la commune avant toute demande de modification.'),
                ], 403);
            }

            if (ContribuableChangeRequest::query()
                ->where('user_id', $user->id)
                ->where('status', 'pending')
                ->exists()) {
                return response()->json([
                    'message' => __('Vous avez déjà une demande de modification en attente.'),
                ], 409);
            }

            $proposedChanges = [];
            foreach ($validated as $field => $value) {
                $proposedChanges['user_'.$field] = $value;
            }

            $changeRequest = ContribuableChangeRequest::create([
                'user_id' => $user->id,
                'proposed_changes' => $proposedChanges,
            ]);

            User::query()
                ->where('role', 'responsable_commune')
                ->get()
                ->each(fn (User $responsable) => $responsable->notify(
                    new ContribuableChangeNotification(
                        'Modification du compte à approuver',
                        'Un contribuable a demandé la modification de son nom ou de son adresse e-mail.',
                        $changeRequest->id,
                        'pending',
                    )
                ));

            return response()->json([
                'message' => __('Votre demande de modification du compte a été envoyée au responsable de la commune pour approbation.'),
                'pending_approval' => true,
                'request' => $changeRequest,
            ], 202);
        }

        $before = $user->only(['nom', 'prenom', 'email']);
        $user->update($validated);

        AuditLog::create([
            'actor_id' => $user->id,
            'action' => 'profile.updated',
            'subject_type' => $user::class,
            'subject_id' => $user->id,
            'description' => 'Modification du profil personnel.',
            'old_values' => $before,
            'new_values' => $user->only(['nom', 'prenom', 'email']),
            'ip_address' => $request->ip(),
        ]);

        return response()->json([
            'user' => $user->fresh()->makeHidden(['password', 'remember_token']),
        ]);
    }
}
