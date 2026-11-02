<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Guidance extends Model
{
    use SoftDeletes;
    
    protected $table = 'guidance';

    protected $primaryKey = 'guidance_id';

    protected $fillable = [
        'title',
        'category',
        'guidance_text',
        'source_reference',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'reviewed_at' => 'datetime',
        ];
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'id');
    }

    public function diseaseClasses(): BelongsToMany
    {
        return $this->belongsToMany(
            DiseaseClass::class,
            'disease_guidance',
            'guidance_id',
            'class_id',
            'guidance_id',
            'class_id'
        );
    }

    public function observationTypes(): BelongsToMany
    {
        return $this->belongsToMany(
            ObservationType::class,
            'observation_guidance',
            'guidance_id',
            'observation_type_id',
            'guidance_id',
            'observation_type_id'
        )->withPivot('minimum_severity');
    }

    public function activityTypes(): BelongsToMany
    {
        return $this->belongsToMany(
            ActivityType::class,
            'activity_guidance',
            'guidance_id',
            'activity_type_id',
            'guidance_id',
            'activity_type_id'
        );
    }
}