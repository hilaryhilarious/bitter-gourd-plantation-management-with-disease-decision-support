<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CropVariety extends Model
{
    protected $primaryKey = 'variety_id';

    public $timestamps = false;

    protected $fillable = [
        'variety_name',
        'description',
    ];

    public function plantations(): HasMany
    {
        return $this->hasMany(Plantation::class, 'variety_id', 'variety_id');
    }
}