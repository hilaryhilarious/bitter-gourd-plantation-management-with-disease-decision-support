<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Activity */
class ActivityResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'activity',
            'id' => $this->getKey(),

            'attributes' => [
                'activityTypeId' => $this->activity_type_id,
                'scheduledAt' => $this->scheduled_at?->toISOString(),
                'completedAt' => $this->completed_at?->toISOString(),
                'status' => $this->status,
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

            'activityType' => $this->whenLoaded(
                'activityType',
                fn () => [
                    'id' => $this->activityType->getKey(),
                    'name' => $this->activityType->activity_name,
                ]
            ),
        ];
    }
}