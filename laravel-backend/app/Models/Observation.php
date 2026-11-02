<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

class Observation extends Model
{
    use HasFactory, SoftDeletes;

    protected $primaryKey = 'observation_id';

    protected $fillable = [
        'observation_type_id',
        'severity',
        'affected_area_description',
        'observed_at',
        'notes',
        'action_taken',
    ];

    protected function casts(): array
    {
        return ['observed_at' => 'datetime'];
    }

    public function plantation(): BelongsTo
    {
        return $this->belongsTo(
            Plantation::class,
            'plantation_id',
            'plantation_id'
        );
    }

    public function observationType(): BelongsTo
    {
        return $this->belongsTo(
            ObservationType::class,
            'observation_type_id',
            'observation_type_id'
        );
    }
}