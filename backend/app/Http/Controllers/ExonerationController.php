<?php

namespace App\Http\Controllers;

use App\Models\EcritureComptable;
use App\Models\Exoneration;
use App\Models\Obligation;
use App\Models\User;
use App\Notifications\ExonerationNotification;
use App\Support\ApiPagination;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class ExonerationController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        abort_unless(
            in_array($user->role, [
                'contribuables',
                'responsable_commune',
                'responsable_financière',
                'administrateur',
            ], true),
            403
        );

        $exonerationsQuery = Exoneration::query()
            ->with([
                'obligation.taxe',
                'obligation.contribuable.contribuable',
                'demandeur:id,nom,prenom,email',
                'approbateur:id,nom,prenom',
                'comptable:id,nom,prenom',
                'ecritureComptable',
            ])
            ->when(
                $user->role === 'contribuables',
                fn ($query) => $query->where('demande_par', $user->id)
            )
            ->orderByDesc('date_demande')
            ->orderByDesc('id');
        $exonerations = ApiPagination::forRequest($exonerationsQuery, $request);

        $ecrituresQuery = EcritureComptable::query()
            ->with([
                'obligation.taxe',
                'obligation.contribuable.contribuable',
                'exoneration',
                'comptable:id,nom,prenom',
            ])
            ->when(
                $user->role === 'contribuables',
                fn ($query) => $query->whereHas(
                    'obligation',
                    fn ($obligations) => $obligations->where('contribuable_id', $user->id)
                )
            )
            ->orderByDesc('date_ecriture')
            ->orderByDesc('id');
        $ecritures = ApiPagination::forRequest($ecrituresQuery, $request);

        $obligationsOuvertes = $user->role === 'contribuables'
            ? Obligation::query()
                ->with('taxe')
                ->where('contribuable_id', $user->id)
                ->whereNotIn('statut', ['annulee', 'payee', 'exoneree', 'partiellement_exoneree'])
                ->whereRaw('montant_du > montant_paye + montant_exonere')
                ->whereDoesntHave('exonerations', fn ($query) => $query
                    ->where('statut', 'en_attente')
                    ->orWhere(fn ($query) => $query
                        ->where('statut', 'approuvee')
                        ->whereNull('date_inscription_comptable')))
                ->whereDoesntHave('paiements', fn ($query) => $query->where('statut', 'pending'))
                ->orderByDesc('date_echeance')
                ->get()
            : collect();

        return response()->json([
            'exonerations' => ApiPagination::items($exonerations),
            'exonerations_pagination' => ApiPagination::metadata($exonerations),
            'ecritures_comptables' => ApiPagination::items($ecritures),
            'ecritures_pagination' => ApiPagination::metadata($ecritures),
            'obligations_ouvertes' => $obligationsOuvertes,
        ]);
    }

    public function store(Request $request)
    {
        abort_unless($request->user()->role === 'contribuables', 403);

        $validated = $request->validate([
            'obligation_id' => ['required', 'integer', 'exists:obligations,id'],
            'motif' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $documentPath = null;

        try {
            $exoneration = DB::transaction(function () use ($request, $validated, &$documentPath): Exoneration {
                $obligation = Obligation::query()
                    ->lockForUpdate()
                    ->findOrFail($validated['obligation_id']);

                abort_unless($obligation->contribuable_id === $request->user()->id, 404);

                $resteAPayer = (float) $obligation->reste_a_payer;

                if ($resteAPayer <= 0 || in_array(
                    $obligation->statut,
                    ['annulee', 'payee', 'exoneree', 'partiellement_exoneree'],
                    true
                )) {
                    throw ValidationException::withMessages([
                        'obligation_id' => __('Cette obligation ne comporte aucun montant pouvant être exonéré.'),
                    ]);
                }

                if ($obligation->paiements()->where('statut', 'pending')->exists()) {
                    throw ValidationException::withMessages([
                        'obligation_id' => __('Attendez la confirmation des paiements en cours avant de demander une exonération.'),
                    ]);
                }

                if ($obligation->exonerations()
                    ->where(fn ($query) => $query
                        ->where('statut', 'en_attente')
                        ->orWhere(fn ($query) => $query
                            ->where('statut', 'approuvee')
                            ->whereNull('date_inscription_comptable')))
                    ->exists()) {
                    throw ValidationException::withMessages([
                        'obligation_id' => __('Une demande d’exonération est déjà en cours pour cette obligation.'),
                    ]);
                }

                $exoneration = Exoneration::query()->create([
                    'obligation_id' => $obligation->id,
                    'motif' => $validated['motif'],
                    'type_exoneration' => 'total',
                    'montant_exonere' => $resteAPayer,
                    'date_demande' => today(),
                    'statut' => 'en_attente',
                    'demande_par' => $request->user()->id,
                ]);

                $documentPath = $this->ensureDocumentFile($exoneration);

                User::query()
                    ->where('role', 'responsable_commune')
                    ->get()
                    ->each(fn (User $responsable) => $responsable->notify(
                        new ExonerationNotification(
                            'Demande d’exonération à examiner',
                            'Un contribuable a soumis une demande motivée pour une obligation fiscale.',
                            $exoneration->id,
                            'en_attente',
                            '/exonerations'
                        )
                    ));

                return $exoneration->load('obligation.taxe');
            });
        } catch (\Throwable $exception) {
            if ($documentPath !== null) {
                Storage::disk('local')->delete($documentPath);
            }

            throw $exception;
        }

        return response()->json([
            'message' => __('Votre demande d’exonération a été envoyée au responsable de la commune.'),
            'exoneration' => $exoneration,
        ], 201);
    }

    public function generateDocument(Request $request, Exoneration $exoneration)
    {
        $this->authorizeDocumentAccess($request, $exoneration);
        $this->ensureDocumentFile($exoneration);

        return response()->json([
            'message' => __('Le document PDF de la demande est prêt.'),
            'document_available' => true,
        ]);
    }

    public function viewDocument(Request $request, Exoneration $exoneration)
    {
        $path = $this->documentPathFor($request, $exoneration);

        return Storage::disk('local')->response(
            $path,
            "demande-exoneration-{$exoneration->id}.pdf",
            [
                'Content-Type' => 'application/pdf',
                'X-Content-Type-Options' => 'nosniff',
            ],
            'inline'
        );
    }

    public function downloadDocument(Request $request, Exoneration $exoneration)
    {
        $path = $this->documentPathFor($request, $exoneration);

        return Storage::disk('local')->download(
            $path,
            "demande-exoneration-{$exoneration->id}.pdf",
            ['Content-Type' => 'application/pdf']
        );
    }

    public function approve(Request $request, Exoneration $exoneration)
    {
        abort_unless($request->user()->role === 'responsable_commune', 403);

        $approved = DB::transaction(function () use ($request, $exoneration): ?Exoneration {
            $lockedRequest = Exoneration::query()
                ->lockForUpdate()
                ->findOrFail($exoneration->id);

            if ($lockedRequest->statut !== 'en_attente') {
                return null;
            }

            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($lockedRequest->obligation_id);

            $resteAPayer = (float) $obligation->reste_a_payer;
            $montant = (float) $lockedRequest->montant_exonere;

            if (
                $resteAPayer <= 0
                || $obligation->paiements()->where('statut', 'pending')->exists()
                || ! $this->requestedAmountIsValid(
                    $lockedRequest->type_exoneration,
                    $montant,
                    $resteAPayer
                )
            ) {
                return null;
            }

            $lockedRequest->update([
                'statut' => 'approuvee',
                'approuve_par' => $request->user()->id,
                'date_decision' => now(),
            ]);

            return $lockedRequest->fresh()->load('demandeur');
        });

        if (! $approved) {
            return response()->json([
                'message' => __('La demande a déjà été traitée ou son montant ne correspond plus au solde restant.'),
            ], 409);
        }

        $approved->demandeur->notify(new ExonerationNotification(
            'Demande d’exonération approuvée',
            'Votre demande a été approuvée. La réduction sera appliquée après son inscription comptable.',
            $approved->id,
            'approuvee',
            '/exonerations'
        ));

        User::query()
            ->where('role', 'responsable_financière')
            ->get()
            ->each(fn (User $comptable) => $comptable->notify(
                new ExonerationNotification(
                    'Exonération approuvée à comptabiliser',
                    'Une exonération approuvée attend son inscription dans le livre de comptes.',
                    $approved->id,
                    'a_comptabiliser',
                    '/exonerations'
                )
            ));

        return response()->json([
            'message' => __('La demande d’exonération a été approuvée.'),
            'exoneration' => $approved,
        ]);
    }

    public function reject(Request $request, Exoneration $exoneration)
    {
        abort_unless($request->user()->role === 'responsable_commune', 403);

        $rejected = DB::transaction(function () use ($request, $exoneration): ?Exoneration {
            $lockedRequest = Exoneration::query()
                ->lockForUpdate()
                ->findOrFail($exoneration->id);

            if ($lockedRequest->statut !== 'en_attente') {
                return null;
            }

            $lockedRequest->update([
                'statut' => 'rejetee',
                'approuve_par' => $request->user()->id,
                'date_decision' => now(),
            ]);

            return $lockedRequest->fresh()->load('demandeur');
        });

        if (! $rejected) {
            return response()->json(['message' => __('Cette demande a déjà été traitée.')], 409);
        }

        $rejected->demandeur->notify(new ExonerationNotification(
            'Demande d’exonération refusée',
            'Le responsable de la commune a refusé votre demande d’exonération.',
            $rejected->id,
            'rejetee',
            '/exonerations'
        ));

        return response()->json([
            'message' => __('La demande d’exonération a été refusée.'),
            'exoneration' => $rejected,
        ]);
    }

    public function registerInLedger(Request $request, Exoneration $exoneration)
    {
        abort_unless($request->user()->role === 'responsable_financière', 403);

        $registered = DB::transaction(function () use ($request, $exoneration): ?Exoneration {
            $lockedRequest = Exoneration::query()
                ->lockForUpdate()
                ->findOrFail($exoneration->id);

            if ($lockedRequest->statut !== 'approuvee' || $lockedRequest->date_inscription_comptable) {
                return null;
            }

            $obligation = Obligation::query()
                ->lockForUpdate()
                ->findOrFail($lockedRequest->obligation_id);
            $montant = (float) $lockedRequest->montant_exonere;
            $resteAPayer = (float) $obligation->reste_a_payer;

            if (
                $montant <= 0
                || $montant > $resteAPayer
                || $obligation->paiements()->where('statut', 'pending')->exists()
            ) {
                return null;
            }

            $dateEcriture = now();

            EcritureComptable::query()->create([
                'obligation_id' => $obligation->id,
                'exoneration_id' => $lockedRequest->id,
                'enregistre_par' => $request->user()->id,
                'montant' => $montant,
                'libelle' => 'Exonération '.$lockedRequest->type_exoneration.' : '.$lockedRequest->motif,
                'date_ecriture' => $dateEcriture,
            ]);

            $obligation->update([
                'montant_exonere' => (float) $obligation->montant_exonere + $montant,
            ]);
            $obligation->refresh()->updateFinancialStatus();

            $lockedRequest->update([
                'inscrit_par' => $request->user()->id,
                'date_inscription_comptable' => $dateEcriture,
            ]);

            return $lockedRequest->fresh()->load([
                'obligation.taxe',
                'obligation.contribuable',
                'demandeur',
                'comptable',
                'ecritureComptable',
            ]);
        });

        if (! $registered) {
            return response()->json([
                'message' => __('Cette exonération ne peut pas être inscrite : vérifiez son approbation et le solde de l’obligation.'),
            ], 409);
        }

        return response()->json([
            'message' => __('L’exonération a été inscrite dans le livre de comptes et le solde a été recalculé.'),
            'exoneration' => $registered,
        ]);
    }

    private function documentPathFor(Request $request, Exoneration $exoneration): string
    {
        $this->authorizeDocumentAccess($request, $exoneration);

        $path = $exoneration->document_path;

        abort_unless($path && Storage::disk('local')->exists($path), 404);

        return $path;
    }

    private function authorizeDocumentAccess(Request $request, Exoneration $exoneration): void
    {
        $user = $request->user();

        abort_unless(in_array($user->role, [
            'contribuables',
            'responsable_commune',
            'responsable_financière',
            'administrateur',
        ], true), 403);

        if ($user->role === 'contribuables') {
            abort_unless($exoneration->demande_par === $user->id, 404);
        }
    }

    private function ensureDocumentFile(Exoneration $exoneration): string
    {
        if ($exoneration->document_path && Storage::disk('local')->exists($exoneration->document_path)) {
            return $exoneration->document_path;
        }

        $exoneration->loadMissing(['obligation.taxe', 'demandeur.contribuable']);
        $documentPath = "contribuables/{$exoneration->demande_par}/exonerations/demande-{$exoneration->id}.pdf";
        $document = Pdf::loadView('pdf.exoneration-request', [
            'exoneration' => $exoneration,
            'obligation' => $exoneration->obligation,
            'taxpayer' => $exoneration->demandeur,
            'amount' => (float) $exoneration->montant_exonere,
        ])->setPaper('a4')->output();

        if (! Storage::disk('local')->put($documentPath, $document)) {
            throw new RuntimeException('Le document PDF de la demande n’a pas pu être enregistré.');
        }

        try {
            if (! $exoneration->forceFill(['document_path' => $documentPath])->save()) {
                throw new RuntimeException('Le chemin du document PDF n’a pas pu être enregistré.');
            }
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($documentPath);

            throw $exception;
        }

        return $documentPath;
    }

    private function requestedAmountIsValid(string $type, float $amount, float $balance): bool
    {
        return $type === 'total'
            ? round($amount, 2) === round($balance, 2)
            : $amount < $balance;
    }
}
