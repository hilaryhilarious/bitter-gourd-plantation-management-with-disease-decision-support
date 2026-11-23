<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class GourDianReferenceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        foreach (['caretaker', 'owner'] as $name) {
            DB::table('roles')->updateOrInsert(
                ['role_name' => $name],
                ['role_name' => $name]
            );
        }

        DB::table('crop_varieties')->updateOrInsert(
            ['variety_name' => 'Galaxy F1'],
            ['variety_name' => 'Galaxy F1']
        );

        foreach ([
            'Watering',
            'Fertilizer application',
            'Pruning',
            'Trellising',
            'Weeding',
            'Other maintenance',
        ] as $name) {
            DB::table('activity_types')->updateOrInsert(
                ['activity_name' => $name],
                ['activity_name' => $name]
            );
        }

        $observationTypes = [
            'pest' => 'Other pest concern',
            'plant_health' => 'Other plant-health concern',
        ];

        foreach ($observationTypes as $category => $name) {
            DB::table('observation_types')->updateOrInsert(
                [
                    'category' => $category,
                    'observation_name' => $name,
                ],
                [
                    'category' => $category,
                    'observation_name' => $name,
                ]
            );
        }
    }
}