<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Harvest extends Model
{
    use HasFactory, SoftDeletes;

    protected $primaryKey = 'harvest_id';

    protected $fillable = [
        'batch_id',
        'harvest_date',
        'quantity_kg',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'harvest_date' => 'date',
            'quantity_kg' => 'decimal:3',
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

    public function plantingBatch(): BelongsTo
    {
        return $this->belongsTo(
            PlantingBatch::class,
            'batch_id',
            'batch_id'
        );
    }
}