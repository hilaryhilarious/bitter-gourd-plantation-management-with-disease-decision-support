<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PlantingBatch extends Model
{
    use SoftDeletes;

    protected $primaryKey = 'batch_id';

    protected $fillable = [
        'plantation_id',
        'plot_label',
        'sown_at',
        'planted_at',
        'seeds_planted',
        'initial_transplanted_count',
        'planting_positions',
        'hill_spacing_m',
        'row_spacing_m',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'sown_at' => 'date',
            'planted_at' => 'date',
            'seeds_planted' => 'integer',
            'initial_transplanted_count' => 'integer',
            'planting_positions' => 'integer',
            'hill_spacing_m' => 'decimal:2',
            'row_spacing_m' => 'decimal:2',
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

    public function populationRecords(): HasMany
    {
        return $this->hasMany(
            PlantPopulationRecord::class,
            'batch_id',
            'batch_id'
        );
    }

    public function replacementRecords(): HasMany
    {
        return $this->hasMany(
            PlantReplacementRecord::class,
            'batch_id',
            'batch_id'
        );
    }

    public function harvests(): HasMany
    {
        return $this->hasMany(
            Harvest::class,
            'batch_id',
            'batch_id'
        );
    }
}