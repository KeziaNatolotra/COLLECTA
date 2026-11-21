<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Paiement extends Model
{
    use HasFactory;

    protected $appends = ['reference'];

    protected $fillable = [
        'obligation_id',
        'initiateur_id',
        'montant',
        'moyen',
        'statut',
        'motif_refus',
        'virement_montant',
        'virement_reference',
        'virement_justificatif',
        'virement_effectue_at',
        'virement_deadline_at',
    ];

    protected $hidden = [
        'virement_justificatif',
    ];

    protected $casts = [
        'montant' => 'decimal:2',
        'virement_montant' => 'decimal:2',
        'virement_effectue_at' => 'datetime',
        'virement_deadline_at' => 'datetime',
    ];

    public function obligation()
    {
        return $this->belongsTo(Obligation::class);
    }

    public function initiateur()
    {
        return $this->belongsTo(User::class, 'initiateur_id');
    }

    public function transaction()
    {
        return $this->hasOne(Transaction::class);
    }

    public function recu()
    {
        return $this->hasOne(Recu::class);
    }

    public function getReferenceAttribute(): string
    {
        return 'CLT-PAY-'.str_pad((string) $this->getKey(), 6, '0', STR_PAD_LEFT);
    }
}
