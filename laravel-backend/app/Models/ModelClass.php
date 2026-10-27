<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ModelClass extends Model
{
    protected $primaryKey = 'model_class_id';

    public $timestamps = false;

    protected $fillable = [
        'model_id',
        'class_id',
        'output_index',
    ];

    protected function casts(): array
    {
        return ['output_index' => 'integer'];
    }

    public function modelVersion(): BelongsTo
    {
        return $this->belongsTo(ModelVersion::class, 'model_id', 'model_id');
    }

    public function diseaseClass(): BelongsTo
    {
        return $this->belongsTo(DiseaseClass::class, 'class_id', 'class_id');
    }

    public function classifications(): HasMany
    {
        return $this->hasMany(
            Classification::class,
            'model_class_id',
            'model_class_id'
        );
    }
}