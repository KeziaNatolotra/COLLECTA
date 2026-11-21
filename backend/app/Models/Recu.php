<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Recu extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (Recu $recu): void {
            if (blank($recu->numero_recu)) {
                $recu->numero_recu = 'CTL-RCT-TMP-'.Str::uuid();
            }
        });

        static::created(function (Recu $recu): void {
            if (! Str::startsWith($recu->numero_recu, 'CTL-RCT-TMP-')) {
                return;
            }

            $recu->forceFill([
                'numero_recu' => 'CTL-RCT-'
                    .($recu->date_emission?->format('Y') ?? now()->format('Y'))
                    .'-'.str_pad((string) $recu->id, 5, '0', STR_PAD_LEFT),
            ])->saveQuietly();
        });
    }

    protected $fillable = [
        'paiement_id',
        'numero_recu',
        'montant',
        'date_emission',
        'statut',
        'motif_annulation',
    ];

    protected $casts = [
        'montant' => 'decimal:2',
        'date_emission' => 'datetime',
    ];

    public function paiement()
    {
        return $this->belongsTo(Paiement::class);
    }
}
