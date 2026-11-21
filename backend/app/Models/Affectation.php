<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Affectation extends Model
{
    use HasFactory;

    protected $fillable = [
        'taxe_id',
        'contribuable_id',
        'periodicite_id',
        'delai_paiement_jours',
        'categorie_contribuable',
        'contribuables_type_id',
        'zone',
        'zone_id',
        'marche',
        'marche_id',
        'secteur',
        'fokontany_id',
        'date_debut',
        'date_fin',
        'is_active',
        'observations',
        'nombre_jours',
        'nombre_nuitees',
        'quantite',
        'prix_reference',
        'surface',
        'nombre_unites',
    ];

    protected $casts = [
        'date_debut' => 'date',
        'date_fin' => 'date',
        'is_active' => 'boolean',
        'nombre_jours' => 'integer',
        'nombre_nuitees' => 'integer',
        'quantite' => 'decimal:2',
        'prix_reference' => 'decimal:2',
        'surface' => 'decimal:2',
        'nombre_unites' => 'integer',
        'delai_paiement_jours' => 'integer',
    ];

    public function taxe(): BelongsTo
    {
        return $this->belongsTo(Taxe::class);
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

    public function contribuable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contribuable_id');
    }
}
