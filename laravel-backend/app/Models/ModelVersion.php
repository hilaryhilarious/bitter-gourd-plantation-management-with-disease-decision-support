<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ModelVersion extends Model
{
    protected $primaryKey = 'model_id';

    public const UPDATED_AT = null;

    protected $fillable = [
        'version_name',
        'model_file_path',
        'input_width',
        'input_height',
        'preprocessing_description',
        'review_threshold',
        'trained_at',
        'deployed_at',
    ];

    protected function casts(): array
    {
        return [
            'input_width' => 'integer',
            'input_height' => 'integer',
            'review_threshold' => 'decimal:5',
            'trained_at' => 'datetime',
            'deployed_at' => 'datetime',
        ];
    }

    public function modelClasses(): HasMany
    {
        return $this->hasMany(ModelClass::class, 'model_id', 'model_id');
    }
}