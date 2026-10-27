<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DiseaseClass extends Model
{
    protected $primaryKey = 'class_id';

    public $timestamps = false;

    protected $fillable = [
        'class_name',
        'description',
        'symptoms',
        'is_active',
    ];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function modelClasses(): HasMany
    {
        return $this->hasMany(ModelClass::class, 'class_id', 'class_id');
    }

    public function guidances(): BelongsToMany
    {
        return $this->belongsToMany(
            Guidance::class,
            'disease_guidance',
            'class_id',
            'guidance_id',
            'class_id',
            'guidance_id'
        );
    }
}