<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Emplacement extends Model
{
    protected $fillable = [
        'code',
        'libelle',
        'type',
        'description',
        'zone_id',
        'marche_id',
        'is_active',
    ];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function zone(): BelongsTo
    {
        return $this->belongsTo(Zone::class);
    }

    public function marche(): BelongsTo
    {
        return $this->belongsTo(Marche::class);
    }
}
