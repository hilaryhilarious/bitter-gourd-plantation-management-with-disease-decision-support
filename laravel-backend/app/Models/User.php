<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use PHPOpenSourceSaver\JWTAuth\Contracts\JWTSubject;
use App\Http\Filters\V1\QueryFilter;
use Illuminate\Database\Eloquent\Builder;
use App\Permissions\V1\Abilities;
use Illuminate\Support\Facades\Auth;
use PHPOpenSourceSaver\JWTAuth\Exceptions\JWTException;
use PHPOpenSourceSaver\JWTAuth\JWTGuard;
use Illuminate\Database\Eloquent\SoftDeletes;

#[Fillable(['name', 'email', 'password'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements JWTSubject
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, SoftDeletes;

    protected $fillable = [
        'name',
        'email',
        'password',
        'municipality',
        'contact_number',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    public function scopeFilter(
        Builder $builder,
        QueryFilter $filters
    ): Builder {
        return $filters->apply($builder);
    }

    public function getJWTIdentifier()
    {
        return $this->getKey();
    }

    /**
     * Get the custom claims added to the JWT.
     *
     * @return array<string, mixed>
     */
    public function getJWTCustomClaims(): array
    {
        return [
            'abilities' => Abilities::getAbilities($this),
        ];
    }

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function role(): BelongsTo
    {
        return $this->belongsTo(Role::class, 'role_id', 'role_id');
    }

    public function plantations(): HasMany
    {
        return $this->hasMany(Plantation::class, 'farmer_id', 'id');
    }

    public function reviewedClassifications(): HasMany
    {
        return $this->hasMany(Classification::class, 'reviewed_by', 'id');
    }

    public function reviewedGuidance(): HasMany
    {
        return $this->hasMany(Guidance::class, 'reviewed_by', 'id');
    }

    public function isOwner(): bool
    {
        return $this->role?->role_name === Role::OWNER;
    }

    public function isCaretaker(): bool
    {
        return $this->role?->role_name === Role::CARETAKER;
    }

    /**
     * Determine whether the current token and account grant an ability.
     */
    public function tokenCan(string $ability): bool
    {
        if ($this->trashed() || $this->status !== 'active') {
            return false;
        }

        try {
            /** @var JWTGuard $guard */
            $guard = Auth::guard('api');

            $payload = $guard->payload();

            if (
                (string) $payload->get('sub')
                !== (string) $this->getKey()
            ) {
                return false;
            }

            $abilities = $payload->get('abilities', []);

            return is_array($abilities)
                && in_array($ability, $abilities, true)
                && in_array(
                    $ability,
                    Abilities::getAbilities($this),
                    true
                );
        } catch (JWTException $exception) {
            return false;
        }
    }
    
}
