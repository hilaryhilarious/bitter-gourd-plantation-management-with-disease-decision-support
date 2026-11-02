<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Observation */
class ObservationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'observation',
            'id' => $this->getKey(),

            'attributes' => [
                'observationTypeId' => $this->observation_type_id,
                'severity' => $this->severity,
                'affectedAreaDescription' => $this->affected_area_description,
                'observedAt' => $this->observed_at?->toISOString(),
                'notes' => $this->notes,
                'actionTaken' => $this->action_taken,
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

            'observationType' => $this->whenLoaded(
                'observationType',
                fn () => [
                    'id' => $this->observationType->getKey(),
                    'category' => $this->observationType->category,
                    'name' => $this->observationType->observation_name,
                ]
            ),
        ];
    }
}