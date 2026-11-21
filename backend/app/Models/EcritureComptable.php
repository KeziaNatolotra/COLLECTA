<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EcritureComptable extends Model
{
    protected $table = 'ecritures_comptables';

    protected $fillable = [
        'obligation_id',
        'exoneration_id',
        'enregistre_par',
        'montant',
        'libelle',
        'date_ecriture',
    ];

    protected function casts(): array
    {
        return [
            'montant' => 'decimal:2',
            'date_ecriture' => 'datetime',
        ];
    }

    public function obligation(): BelongsTo
    {
        return $this->belongsTo(Obligation::class);
    }

    public function exoneration(): BelongsTo
    {
        return $this->belongsTo(Exoneration::class);
    }

    public function comptable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'enregistre_par');
    }
}
