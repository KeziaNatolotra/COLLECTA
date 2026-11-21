<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class QrCode extends Model
{
    use HasFactory;

    protected $fillable = [
        'contribuable_id',
        'code',
        'is_active',
        'genere_at',
        'desactive_at',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'genere_at' => 'datetime',
        'desactive_at' => 'datetime',
    ];

    public static function ensureActiveFor(Contribuable $contribuable): self
    {
        return DB::transaction(function () use ($contribuable): self {
            $profil = Contribuable::query()
                ->lockForUpdate()
                ->findOrFail($contribuable->getKey());

            return $profil->qrCodes()->where('is_active', true)->first()
                ?? self::createFor($profil);
        });
    }

    public static function createFor(Contribuable $contribuable): self
    {
        return $contribuable->qrCodes()->create([
            'code' => 'CLT-QR-'.Str::upper(Str::random(12)),
            'is_active' => true,
            'genere_at' => now(),
        ]);
    }

    public function contribuable()
    {
        return $this->belongsTo(Contribuable::class);
    }
}
