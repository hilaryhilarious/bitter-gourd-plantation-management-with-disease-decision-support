<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Classification extends Model
{
    protected $primaryKey = 'classification_id';

    public $timestamps = false;

    protected $fillable = [
        'model_class_id',
        'image_storage_path',
        'confidence_score',
        'classified_at',
    ];

    protected function casts(): array
    {
        return [
            'confidence_score' => 'decimal:5',
            'classified_at' => 'datetime',
            'inference_metadata' => 'array',
            'reviewed_at' => 'datetime',
        ];
    }

    public function plantation(): BelongsTo
    {
        return $this->belongsTo(
            Plantation::class,
            'plantation_id',
            'plantation_id'
        );
    }

    public function modelClass(): BelongsTo
    {
        return $this->belongsTo(
            ModelClass::class,
            'model_class_id',
            'model_class_id'
        );
    }

    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by', 'id');
    }
}