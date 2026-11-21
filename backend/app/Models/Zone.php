<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class Zone extends Model
{
    protected $fillable = [
        'nom',
    ];

    public function contribuables(): HasMany
    {
        return $this->hasMany(
            Contribuable::class,
            'zone_id'
        );
    }

    public function agents(): BelongsToMany
    {
        return $this->belongsToMany(
            Agent::class,
            'agent_zones',
            'zone_id',
            'agent_id'
        )->withTimestamps();
    }
}