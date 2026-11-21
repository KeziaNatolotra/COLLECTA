<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Transaction extends Model
{
    use HasFactory;

    protected static function booted(): void
    {
        static::creating(function (Transaction $transaction): void {
            if (blank($transaction->reference_externe)) {
                $transaction->reference_externe = 'CTL-TXN-TMP-'.Str::uuid();
            }
        });

        static::created(function (Transaction $transaction): void {
            if (! Str::startsWith($transaction->reference_externe, 'CTL-TXN-TMP-')) {
                return;
            }

            $transaction->forceFill([
                'reference_externe' => 'CTL-TXN-'
                    .($transaction->created_at?->format('Y') ?? now()->format('Y'))
                    .'-'.str_pad((string) $transaction->id, 5, '0', STR_PAD_LEFT),
            ])->saveQuietly();
        });
    }

    protected $hidden = [
        'callback_payload',
    ];

    protected $fillable = [
        'paiement_id',
        'reference_externe',
        'operateur',
        'numero_telephone',
        'statut',
        'callback_recu_at',
        'callback_payload',
    ];

    protected $casts = [
        'callback_recu_at' => 'datetime',
        'callback_payload' => 'array',
    ];

    public function paiement()
    {
        return $this->belongsTo(Paiement::class);
    }
}
