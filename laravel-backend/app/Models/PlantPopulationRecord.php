
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlantPopulationRecord extends Model
{
    use SoftDeletes;

    protected $primaryKey = 'population_record_id';

    protected $fillable = [
        'batch_id',
        'recorded_at',
        'germinated_count',
        'living_count',
        'casualty_count',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'recorded_at' => 'date',
            'germinated_count' => 'integer',
            'living_count' => 'integer',
            'casualty_count' => 'integer',
        ];
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(
            PlantingBatch::class,
            'batch_id',
            'batch_id'
        );
    }
}