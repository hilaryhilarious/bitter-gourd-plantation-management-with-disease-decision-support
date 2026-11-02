<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Harvest */
class HarvestResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'harvest',
            'id' => $this->getKey(),

            'attributes' => [
                'harvestDate' => $this->harvest_date?->toDateString(),
                'quantityKg' => $this->quantity_kg,
                'notes' => $this->notes,
                'createdAt' => $this->created_at?->toISOString(),
                'updatedAt' => $this->updated_at?->toISOString(),
                'deletedAt' => $this->deleted_at?->toISOString(),
            ],

            'relationships' => [
                'plantation' => [
                    'data' => [
                        'type' => 'plantation',
                        'id' => $this->plantation_id,
                    ],
                ],
            ],
        ];
    }
}