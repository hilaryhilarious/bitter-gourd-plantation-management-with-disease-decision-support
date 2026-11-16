
<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlantReplacementRecord extends Model
{
    use SoftDeletes;

    protected $primaryKey = 'replacement_id';

    protected $fillable = [
        'batch_id',
        'replaced_at',
        'quantity',
        'reason',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'replaced_at' => 'date',
            'quantity' => 'integer',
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