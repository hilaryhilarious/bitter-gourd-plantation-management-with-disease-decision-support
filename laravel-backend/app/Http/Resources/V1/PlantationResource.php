<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Plantation */
class PlantationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'type' => 'plantation',
            'id' => $this->getKey(),

            'historyCounts' => $this->when(
                $request->routeIs('plantations.history'),
                fn () => [
                    'classifications' => $this->classifications_count,
                    'observations' => $this->observations_count,
                    'activities' => $this->activities_count,
                    'harvests' => $this->harvests_count,
                ]
            ),

            'attributes' => [
                'plantationName' => $this->plantation_name,
                'deletedAt' => $this->deleted_at?->toISOString(),

                'locationDescription' => $this->when(
                $request->routeIs([
                    'plantations.show',
                    'plantations.history',
                ]),
                $this->location_description
            ),

                'areaSqm' => $this->area_sqm,
                'plantingDate' => $this->planting_date?->toDateString(),
                'expectedHarvestDate' => $this->expected_harvest_date?->toDateString(),
                'status' => $this->status,
                'createdAt' => $this->created_at?->toISOString(),
                'updatedAt' => $this->updated_at?->toISOString(),
            ],

            'relationships' => [
                'caretaker' => [
                    'data' => [
                        'type' => 'user',
                        'id' => $this->farmer_id,
                    ],

                    'links' => [
                        'related' => route('caretakers.show', [
                            'caretaker' => $this->farmer_id,
                        ]),
                    ],
                ],

                'variety' => [
                    'data' => [
                        'type' => 'cropVariety',
                        'id' => $this->variety_id,
                    ],
                ],
            ],

            'includes' => new UserResource(
                $this->whenLoaded('caretaker')
            ),

            'links' => [
                'self' => $this->trashed()
                    ? route('plantations.history', [
                        'id' => $this->getKey(),
                    ])
                    : route('plantations.show', [
                        'plantation' => $this->getKey(),
                    ]),
            ],
        ];
    }
}