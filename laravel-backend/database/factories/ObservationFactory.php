<?php

namespace Database\Factories;

use App\Models\Observation;
use App\Models\ObservationType;
use App\Models\Plantation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Observation>
 */
class ObservationFactory extends Factory
{
    protected $model = Observation::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'plantation_id' => Plantation::factory(),

            'observation_type_id' => ObservationType::query()
                ->where('category', 'plant_health')
                ->where('observation_name', 'Other plant-health concern')
                ->sole()
                ->observation_type_id,

            'severity' => 'low',
            'affected_area_description' => 'DEMO area',
            'observed_at' => now(),

            'notes' => 'DEMO only: fictional caretaker observation',
            'action_taken' => null,
        ];
    }
}
