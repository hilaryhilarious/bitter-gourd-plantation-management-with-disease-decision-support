<?php

namespace Database\Factories;

use App\Models\CropVariety;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Plantation>
 */
class PlantationFactory extends Factory
{
    protected $model = Plantation::class;

    public function definition(): array
    {
        return [
            'farmer_id' => User::factory(),

            'variety_id' => CropVariety::query()
                ->where('variety_name', 'Galaxy F1')
                ->sole()
                ->variety_id,

            'plantation_name' => 'DEMO Plot '
                .fake()->unique()->numerify('#####'),

            'location_description' => 'Fictional development record',

            'area_sqm' => fake()->numberBetween(100, 1000),

            'planting_date' => now()->subDays(30)->toDateString(),
            'expected_harvest_date' => null,
            'status' => 'active',
        ];
    }
}