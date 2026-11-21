<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Periodicite extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'libelle',
        'frequence',
        'jour_echeance',
        'mois_echeance',
        'delai_echeance_jours',
        'date_debut',
        'date_fin',
        'regles_echeance',
        'description',
        'is_active',
    ];

    protected $casts = [
        'jour_echeance' => 'integer',
        'mois_echeance' => 'integer',
        'delai_echeance_jours' => 'integer',
        'date_debut' => 'date',
        'date_fin' => 'date',
        'is_active' => 'boolean',
    ];

    public function taxes(): HasMany
    {
        return $this->hasMany(Taxe::class);
    }
}