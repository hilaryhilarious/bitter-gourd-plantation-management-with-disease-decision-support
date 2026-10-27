<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ActivityType extends Model
{
    protected $primaryKey = 'activity_type_id';

    public $timestamps = false;

    protected $fillable = [
        'activity_name',
        'description',
    ];

    public function activities(): HasMany
    {
        return $this->hasMany(
            Activity::class,
            'activity_type_id',
            'activity_type_id'
        );
    }

    public function guidances(): BelongsToMany
    {
        return $this->belongsToMany(
            Guidance::class,
            'activity_guidance',
            'activity_type_id',
            'guidance_id',
            'activity_type_id',
            'guidance_id'
        );
    }
}