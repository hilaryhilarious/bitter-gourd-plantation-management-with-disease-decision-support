<?php

namespace Database\Factories;

use App\Models\Activity;
use App\Models\ActivityType;
use App\Models\Plantation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Activity>
 */
class ActivityFactory extends Factory
{
    protected $model = Activity::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'plantation_id' => Plantation::factory(),

            'activity_type_id' => ActivityType::query()
                ->where('activity_name', 'Watering')
                ->sole()
                ->activity_type_id,

            'scheduled_at' => now(),
            'completed_at' => null,
            'status' => 'planned',

            'notes' => 'DEMO only: fictional planned activity',
        ];
    }
}
