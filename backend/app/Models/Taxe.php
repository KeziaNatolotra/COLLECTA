<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Taxe extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'libelle',
        'description',
        'nature',
        'type_montant',
        'montant_fixe',
        'regle_calcul',
        'base_calcul',
        'parametres_calcul',
        'tranches',
        'tarif_unitaire',
        'periodicite_id',
        'n',
        'date_debut',
        'date_fin',
        'delai_paiement_jours',
        'partiel',
        'penalite_type',
        'penalite_valeur',
        'categorie_contribuable',
        'zone',
        'marche',
        'secteur',
        'contribuables_type_id',
        'zone_id',
        'marche_id',
        'fokontany_id',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'montant_fixe' => 'decimal:2',
            'tarif_unitaire' => 'decimal:2',
            'parametres_calcul' => 'array',
            'tranches' => 'array',
            'penalite_valeur' => 'decimal:2',
            'date_debut' => 'date',
            'date_fin' => 'date',
            'n' => 'integer',
            'delai_paiement_jours' => 'integer',
            'partiel' => 'boolean',
            'is_active' => 'boolean',
        ];
    }

    protected $appends = ['montant', 'delai'];

    public function getMontantAttribute(): ?string
    {
        return $this->montant_fixe;
    }

    public function getDelaiAttribute(): int
    {
        return (int) $this->delai_paiement_jours;
    }

    public function periodicite(): BelongsTo
    {
        return $this->belongsTo(Periodicite::class);
    }

    public function contribuableType(): BelongsTo
    {
        return $this->belongsTo(ContribuableType::class, 'contribuables_type_id');
    }

    public function zoneReference(): BelongsTo
    {
        return $this->belongsTo(Zone::class, 'zone_id');
    }

    public function marcheReference(): BelongsTo
    {
        return $this->belongsTo(Marche::class, 'marche_id');
    }

    public function fokontanyReference(): BelongsTo
    {
        return $this->belongsTo(Fokontany::class, 'fokontany_id');
    }

    public function affectations(): HasMany
    {
        return $this->hasMany(Affectation::class);
    }

    public function obligations(): HasMany
    {
        return $this->hasMany(Obligation::class);
    }
}
