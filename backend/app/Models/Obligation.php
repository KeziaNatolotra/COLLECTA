<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Obligation extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (Obligation $obligation): void {
            if (blank($obligation->reference)) {
                $obligation->reference = 'CTL-OBL-TMP-'.Str::uuid();
            }
        });

        static::created(function (Obligation $obligation): void {
            if (! Str::startsWith($obligation->reference, 'CTL-OBL-TMP-')) {
                return;
            }

            $obligation->forceFill([
                'reference' => 'CTL-OBL-'
                    .($obligation->created_at?->format('Y') ?? now()->format('Y'))
                    .'-'.str_pad((string) $obligation->id, 5, '0', STR_PAD_LEFT),
            ])->saveQuietly();
        });
    }

    protected $fillable = [
        'contribuable_id',
        'taxe_id',
        'affectation_id',
        'periode_debut',
        'periode_fin',
        'date_echeance',
        'montant_du',
        'montant_paye',
        'montant_exonere',
        'statut',
        'motif_annulation',
        'observations',
        'configuration_calcul',
    ];

    protected $appends = ['reste_a_payer'];

    protected $casts = [
        'periode_debut' => 'date',
        'periode_fin' => 'date',
        'date_echeance' => 'date',
        'montant_du' => 'decimal:2',
        'montant_paye' => 'decimal:2',
        'montant_exonere' => 'decimal:2',
        'penalite' => 'decimal:2',
        'configuration_calcul' => 'array',
    ];

    public function contribuable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contribuable_id');
    }

    public function taxe(): BelongsTo
    {
        return $this->belongsTo(Taxe::class);
    }

    public function affectation(): BelongsTo
    {
        return $this->belongsTo(Affectation::class);
    }

    public function exonerations(): HasMany
    {
        return $this->hasMany(Exoneration::class);
    }

    public function ecrituresComptables(): HasMany
    {
        return $this->hasMany(EcritureComptable::class);
    }

    public function paiements(): HasMany
    {
        return $this->hasMany(Paiement::class);
    }

    public function updateFinancialStatus(): void
    {
        $montantDu = (float) $this->montant_du;
        $montantPaye = (float) $this->montant_paye;
        $montantExonere = (float) $this->montant_exonere;

        if ($montantPaye + $montantExonere >= $montantDu) {
            $statut = $montantPaye >= $montantDu
                ? 'payee'
                : ($montantExonere >= $montantDu
                    ? 'exoneree'
                    : 'partiellement_exoneree');
        } elseif ($montantPaye > 0) {
            $statut = 'partiellement_payee';
        } else {
            $statut = $this->date_echeance?->isBefore(today()) ? 'en_retard' : 'a_payer';
        }

        $this->update(['statut' => $statut]);
    }

    public function getResteAPayerAttribute(): string
    {
        return number_format(
            max(
                0,
                (float) $this->montant_du
                    - (float) $this->montant_paye
                    - (float) $this->montant_exonere
            ),
            2,
            '.',
            ''
        );
    }
}
