<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Controle extends Model
{
    protected $fillable = [
        'client_operation_id',
        'agent_id',
        'contribuable_id',
        'qr_code',
        'statut',
        'observation',
        'latitude',
        'longitude',
        'effectue_at',
        'synchronise_at',
    ];

    protected function casts(): array
    {
        return [
            'latitude' => 'decimal:7',
            'longitude' => 'decimal:7',
            'effectue_at' => 'datetime',
            'synchronise_at' => 'datetime',
        ];
    }

    public function agent(): BelongsTo
    {
        return $this->belongsTo(Agent::class);
    }

    public function contribuable(): BelongsTo
    {
        return $this->belongsTo(User::class, 'contribuable_id');
    }
}
