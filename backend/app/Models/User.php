<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Support\Facades\DB;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use App\Models\Agent;
use Illuminate\Auth\MustVerifyEmail as MustVerifyEmailTrait;
use Illuminate\Contracts\Auth\MustVerifyEmail;
use RuntimeException;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable;
    use MustVerifyEmailTrait;

    public const REFERENCE_PREFIXES = [
        'administrateur' => 'CTL-AD',
        'responsable_financière' => 'CTL-RF',
        'responsable_commune' => 'CTL-RC',
        'agent_collecteur' => 'CTL-AG',
    ];

    /**
     * Attributs pouvant être remplis.
     */
    protected $fillable = [
        'nom',
        'prenom',
        'email',
        'password',
        'role',
        'is_active',
    ];

    /**
     * Attributs cachés.
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Casts.
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Relation User -> Contribuable.
     *
     * Un compte contribuable possède un profil contribuable.
     */
    public function contribuable()
    {
        return $this->hasOne(Contribuable::class, 'user_id');
    }

    /**
     * Vérifier une permission.
     */
    public function hasPermission(string $permission): bool
    {
        return DB::table('role_permissions')
            ->join(
                'permissions',
                'permissions.id',
                '=',
                'role_permissions.permission_id'
            )
            ->join(
                'roles',
                'roles.id',
                '=',
                'role_permissions.role_id'
            )
            ->where(
                'roles.nom',
                $this->role
            )
            ->where(
                'roles.is_active',
                true
            )
            ->where(
                'permissions.nom',
                $permission
            )
            ->where(
                'permissions.is_active',
                true
            )
            ->exists();
    }
        public function affectations(): HasMany
    {
        return $this->hasMany(Affectation::class, 'contribuable_id');
    }

    public function obligations(): HasMany
    {
        return $this->hasMany(Obligation::class, 'contribuable_id');
    }

    public function controlesCommeContribuable(): HasMany
    {
        return $this->hasMany(Controle::class, 'contribuable_id');
    }

    public function agent(): HasOne
    {
        return $this->hasOne(Agent::class);
    }

    protected static function booted(): void
    {
        static::creating(function (User $user): void {
            $prefix = self::REFERENCE_PREFIXES[$user->role] ?? null;

            if ($prefix === null) {
                return;
            }

            $nextNumber = DB::transaction(function () use ($user): int {
                $sequence = DB::table('user_reference_sequences')
                    ->where('role', $user->role)
                    ->lockForUpdate()
                    ->first();

                if ($sequence === null) {
                    throw new RuntimeException(
                        "Aucune séquence de référence n'est configurée pour le rôle {$user->role}."
                    );
                }

                $nextNumber = (int) $sequence->last_number + 1;

                DB::table('user_reference_sequences')
                    ->where('role', $user->role)
                    ->update(['last_number' => $nextNumber]);

                return $nextNumber;
            });

            $user->reference = $prefix.'-'.str_pad(
                (string) $nextNumber,
                5,
                '0',
                STR_PAD_LEFT
            );
        });

        static::created(fn (User $user) => $user->ensureAgentProfile());
        static::updated(function (User $user): void {
            if ($user->wasChanged('role')) {
                $user->ensureAgentProfile();
            }
        });
    }

    private function ensureAgentProfile(): void
    {
        if ($this->role === 'agent_collecteur') {
            $this->agent()->firstOrCreate();
        }
    }

    public function notificationSettings(): HasOne
    {
        return $this->hasOne(UserNotificationSetting::class);
    }
}
