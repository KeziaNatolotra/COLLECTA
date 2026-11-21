<?php

namespace App\Notifications;

use App\Models\Paiement;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

class CashPaymentNotification extends Notification
{
    use Queueable;

    public const COLLECTION_RECORDED = 'payment.cash.collection_recorded';

    public const VALIDATION_REQUESTED = 'payment.cash.validation_requested';

    public const VALIDATED = 'payment.cash.validated';

    public const REJECTED = 'payment.cash.rejected';

    public const MISSED_TRANSFER_REASON = 'L’encaissement a été refusé car aucun virement n’a été effectué dans le délai';

    public function __construct(
        private readonly Paiement $paiement,
        private readonly string $event,
        private readonly ?float $remainingBalance = null,
        private readonly ?string $reason = null,
    ) {}

    public function via(object $notifiable): array
    {
        return ['database'];
    }

    public function toDatabase(object $notifiable): array
    {
        $this->paiement->loadMissing([
            'initiateur:id,nom,prenom',
            'obligation.contribuable:id,nom,prenom',
            'obligation.taxe:id,libelle',
        ]);

        $collector = trim(
            ($this->paiement->initiateur?->prenom ?? '')
            .' '
            .($this->paiement->initiateur?->nom ?? '')
        ) ?: 'Agent collecteur';
        $taxpayer = trim(
            ($this->paiement->obligation?->contribuable?->nom ?? '')
            .' '
            .($this->paiement->obligation?->contribuable?->prenom ?? '')
        );
        $amount = $this->formatAmount((float) $this->paiement->montant);
        $isCollectionRecorded = $this->event === self::COLLECTION_RECORDED;
        $isRequest = $this->event === self::VALIDATION_REQUESTED;
        $isRejected = $this->event === self::REJECTED;
        $isTaxpayer = $notifiable instanceof User
            && $notifiable->id === (int) $this->paiement->obligation?->contribuable_id;
        $reason = rtrim($this->reason ?? '', ". \t\n\r\0\x0B");
        if ($reason === self::MISSED_TRANSFER_REASON) {
            $reason = __(self::MISSED_TRANSFER_REASON);
        }
        $message = match (true) {
            $isCollectionRecorded => __(':collector a enregistré un encaissement de :amount Ar auprès de :taxpayer. Virement attendu avant 20 h.', [
                'collector' => $collector,
                'amount' => $amount,
                'taxpayer' => $taxpayer,
            ]),
            $isRequest => __(':collector a déclaré le virement de :amount Ar pour :taxpayer. Référence : :reference.', [
                'collector' => $collector,
                'amount' => $amount,
                'taxpayer' => $taxpayer,
                'reference' => $this->paiement->virement_reference,
            ]),
            $isRejected && $isTaxpayer => __('Votre paiement en espèces a été refusé. Motif : :reason. Agent collecteur : :collector.', [
                'reason' => $reason,
                'collector' => $collector,
            ]),
            $isRejected => __('Votre encaissement de :amount Ar a été refusé par la responsable financière. Motif : :reason.', [
                'amount' => $amount,
                'reason' => $reason,
            ]),
            $isTaxpayer => __('Votre paiement en espèces a été validé.'),
            default => __('Votre encaissement de :amount Ar a été validé. Solde restant : :balance Ar.', [
                'amount' => $amount,
                'balance' => $this->formatAmount($this->remainingBalance ?? 0),
            ]),
        };

        return [
            'type' => $this->event,
            'title' => match ($this->event) {
                self::COLLECTION_RECORDED => __('Encaissement en attente de virement'),
                self::VALIDATION_REQUESTED => __('Virement à valider'),
                self::REJECTED => __('Paiement en espèces refusé'),
                default => __('Paiement en espèces validé'),
            },
            'message' => $message,
            'payment_id' => $this->paiement->id,
            'montant' => (float) $this->paiement->montant,
            'statut' => $this->paiement->statut,
            'motif_refus' => $this->paiement->motif_refus,
            'reference_virement' => $this->paiement->virement_reference,
            'montant_virement' => $this->paiement->virement_montant,
            'agent' => $collector,
            'contribuable' => $taxpayer,
            'taxe' => $this->paiement->obligation?->taxe?->libelle,
            'url' => '/paiements',
        ];
    }

    private function formatAmount(float $amount): string
    {
        return number_format($amount, 0, ',', ' ');
    }
}
