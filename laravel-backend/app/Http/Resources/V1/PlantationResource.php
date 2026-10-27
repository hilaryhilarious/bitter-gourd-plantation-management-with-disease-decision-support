<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlantationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'plantation',

            'id' => $this->getKey(),

            'attributes' => [
                'plantationName' => $this->plantation_name,
                'locationDescription' => $this->location_description,
                'areaSqm' => $this->area_sqm,

                'plantingDate' => $this->planting_date?->toDateString(),

                'expectedHarvestDate' =>
                    $this->expected_harvest_date?->toDateString(),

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
                ],

                'variety' => [
                    'data' => [
                        'type' => 'cropVariety',
                        'id' => $this->variety_id,
                    ],
                ],
            ],

            'links' => [
                'self' => route('plantations.show', [
                    'plantation' => $this->getKey(),
                ]),
            ],
        ];
    }
}
