<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ObservationType extends Model
{
    protected $primaryKey = 'observation_type_id';

    public $timestamps = false;

    protected $fillable = [
        'category',
        'observation_name',
        'description',
    ];

    public function observations(): HasMany
    {
        return $this->hasMany(
            Observation::class,
            'observation_type_id',
            'observation_type_id'
        );
    }

    public function guidances(): BelongsToMany
    {
        return $this->belongsToMany(
            Guidance::class,
            'observation_guidance',
            'observation_type_id',
            'guidance_id',
            'observation_type_id',
            'guidance_id'
        )->withPivot('minimum_severity');
    }
}