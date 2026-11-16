<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Http\Filters\V1\QueryFilter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\SoftDeletes;

class Plantation extends Model
{
    use HasFactory, SoftDeletes;

    protected $primaryKey = 'plantation_id';

    protected $fillable = [
        'farmer_id',
        'variety_id',
        'plantation_name',
        'location_description',
        'area_sqm',
        'planting_date',
        'expected_harvest_date',
        'status',
    ];

    protected function casts(): array
    {
        return [
            'area_sqm' => 'decimal:2',
            'planting_date' => 'date',
            'expected_harvest_date' => 'date',
        ];
    }

    public function caretaker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'farmer_id', 'id')
            ->withTrashed();
    }

    public function variety(): BelongsTo
    {
        return $this->belongsTo(CropVariety::class, 'variety_id', 'variety_id');
    }

    public function classifications(): HasMany
    {
        return $this->hasMany(Classification::class, 'plantation_id', 'plantation_id');
    }

    public function observations(): HasMany
    {
        return $this->hasMany(Observation::class, 'plantation_id', 'plantation_id');
    }

    public function activities(): HasMany
    {
        return $this->hasMany(Activity::class, 'plantation_id', 'plantation_id');
    }

    public function harvests(): HasMany
    {
        return $this->hasMany(Harvest::class, 'plantation_id', 'plantation_id');
    }

    public function scopeFilter(
    Builder $builder,
    QueryFilter $filters
    ): Builder {
        return $filters->apply($builder);
    }

    public function plantingBatches(): HasMany
    {
        return $this->hasMany(
            PlantingBatch::class,
            'plantation_id',
            'plantation_id'
        );
    }
}