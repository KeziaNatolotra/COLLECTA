<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Contribuable extends Model
{
    use HasFactory;

    protected $table = 'contribuables';

    protected static function booted(): void
    {
        static::creating(function (Contribuable $contribuable): void {
            if (filled($contribuable->reference)) {
                return;
            }

            $references = static::query()
                ->where(function ($query): void {
                    $query->where('reference', 'like', 'CLT-C-%')
                        ->orWhere('reference', 'like', 'CONT-%');
                })
                ->lockForUpdate()
                ->pluck('reference');

            $lastNumber = $references
                ->map(function (string $reference): int {
                    return preg_match('/^(?:CLT-C|CONT)-(\d+)$/i', $reference, $matches)
                        ? (int) $matches[1]
                        : 0;
                })
                ->max();

            $nextNumber = ($lastNumber ?? 0) + 1;

            do {
                $reference = 'CLT-C-'.str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);
                $nextNumber++;
            } while (static::query()->where('reference', $reference)->exists());

            $contribuable->reference = $reference;
        });
    }

    protected $fillable = [
        'user_id',
        'reference',
        'raison_sociale',
        'cin',
        'nif',
        'stat',
        'telephone',
        'adresse',
        'fokontany_id',
        'contribuables_type_id',
        'zone_id',
        'marche_id',
        'activite',
        'emplacement',
        'surface',
        'nombre_unites',
        'date_inscription',
        'statut',
    ];

    protected function casts(): array
    {
        return [
            'surface' => 'decimal:2',
            'nombre_unites' => 'integer',
        ];
    }

    public function contribuableType()
    {
        return $this->belongsTo(
            ContribuableType::class,
            'contribuables_type_id'
        );
    }

    public function fokontany()
    {
        return $this->belongsTo(
            Fokontany::class,
            'fokontany_id'
        );
    }

    public function zone()
    {
        return $this->belongsTo(
            Zone::class,
            'zone_id'
        );
    }

    public function marche()
    {
        return $this->belongsTo(
            Marche::class,
            'marche_id'
        );
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function qrCodes(): HasMany
    {
        return $this->hasMany(QrCode::class);
    }
}
