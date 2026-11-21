<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Marche extends Model
{
    protected $fillable = [
        'nom',
    ];

    public function contribuables(): HasMany
    {
        return $this->hasMany(Contribuable::class, 'marche_id');
    }
}