<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Fokontany extends Model
{

    protected $table = 'fokontany';

    protected $fillable = [
        'nom',
    ];

    public function contribuables(): HasMany
    {
        return $this->hasMany(Contribuable::class, 'fokontany_id');
    }
}