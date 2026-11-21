<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Agent extends Model
{
    protected $fillable = [
        'user_id',
    ];

    protected $hidden = [
        'user',
    ];

    protected $appends = [
        'nom',
        'prenom',
        'email',
        'is_active',
        'reference',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function zonesAssignees(): BelongsToMany
    {
        return $this->belongsToMany(
            Zone::class,
            'agent_zones',
            'agent_id',
            'zone_id'
        )->withTimestamps();
    }

    public function controles(): HasMany
    {
        return $this->hasMany(Controle::class);
    }

    public function getNomAttribute(): ?string
    {
        return $this->user?->nom;
    }

    public function getPrenomAttribute(): ?string
    {
        return $this->user?->prenom;
    }

    public function getEmailAttribute(): ?string
    {
        return $this->user?->email;
    }

    public function getIsActiveAttribute(): ?bool
    {
        return $this->user?->is_active;
    }

    public function getReferenceAttribute(): ?string
    {
        return $this->user?->reference;
    }
}
