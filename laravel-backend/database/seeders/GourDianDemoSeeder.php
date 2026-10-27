<?php

namespace Database\Seeders;

use App\Models\Activity;
use App\Models\Harvest;
use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GourDianDemoSeeder extends Seeder
{
    public function run(): void
    {
        if (!app()->environment('local', 'testing')) {
            throw new \RuntimeException(
                'Demo data is allowed only in local/testing environments.'
            );
        }

        $this->call(GourDianReferenceSeeder::class);

        if (
            User::where(
                'email',
                'demo-caretaker@gourdian.test'
            )->exists()
        ) {
            $this->command?->info(
                'Demo records already exist. Skipping.'
            );

            return;
        }

        DB::transaction(function () {
            $user = User::factory()->create([
                'name' => 'DEMO Caretaker',
                'email' => 'demo-caretaker@gourdian.test',
            ]);

            $plantations = Plantation::factory()
                ->count(3)
                ->create([
                    'farmer_id' => $user->id,
                ]);

            foreach ($plantations as $plantation) {
                $attributes = [
                    'plantation_id' => $plantation->plantation_id,
                ];

                Observation::factory()
                    ->count(2)
                    ->create($attributes);

                Activity::factory()
                    ->count(2)
                    ->create($attributes);

                Harvest::factory()
                    ->count(2)
                    ->create($attributes);
            }
        });
    }
}