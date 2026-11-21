<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Exoneration extends Model
{
    protected $hidden = [
        'document_path',
    ];

    protected $appends = [
        'document_available',
    ];

    protected $fillable = [
        'obligation_id',
        'motif',
        'type_exoneration',
        'montant_exonere',
        'date_demande',
        'statut',
        'demande_par',
        'approuve_par',
        'date_decision',
        'inscrit_par',
        'date_inscription_comptable',
        'document_path',
    ];

    public function getDocumentAvailableAttribute(): bool
    {
        return filled($this->document_path);
    }

    protected function casts(): array
    {
        return [
            'montant_exonere' => 'decimal:2',
            'date_demande' => 'date',
            'date_decision' => 'datetime',
            'date_inscription_comptable' => 'datetime',
        ];
    }

    public function obligation(): BelongsTo
    {
        return $this->belongsTo(Obligation::class);
    }

    public function demandeur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'demande_par');
    }

    public function approbateur(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approuve_par');
    }

    public function comptable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'inscrit_par');
    }

    public function ecritureComptable(): HasOne
    {
        return $this->hasOne(EcritureComptable::class);
    }
}
