<?php

namespace Database\Factories;

use App\Models\Harvest;
use App\Models\Plantation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Harvest>
 */
class HarvestFactory extends Factory
{
    protected $model = Harvest::class;
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'plantation_id' => Plantation::factory(),
            'harvest_date' => now()->toDateString(),
            'quantity_kg' => fake()->randomFloat(3, 1, 20),

            'notes' => 'DEMO only: fictional harvest quantity',
        ];
    }
}
