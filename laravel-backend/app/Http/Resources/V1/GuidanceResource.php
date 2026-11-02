<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Guidance */
class GuidanceResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'guidance',
            'id' => $this->getKey(),

            'attributes' => [
                'title' => $this->title,
                'category' => $this->category,
                'guidanceText' => $this->guidance_text,
                'sourceReference' => $this->source_reference,
                'isActive' => $this->is_active,
                'reviewedBy' => $this->reviewed_by,
                'reviewedAt' => $this->reviewed_at?->toISOString(),
                'createdAt' => $this->created_at?->toISOString(),
                'updatedAt' => $this->updated_at?->toISOString(),
                'deletedAt' => $this->deleted_at?->toISOString(),
            ],

            'relationships' => [
                'diseaseClassIds' => $this->whenLoaded(
                    'diseaseClasses',
                    fn () => $this->diseaseClasses
                        ->pluck('class_id')
                        ->values()
                        ->all()
                ),

                'activityTypeIds' => $this->whenLoaded(
                    'activityTypes',
                    fn () => $this->activityTypes
                        ->pluck('activity_type_id')
                        ->values()
                        ->all()
                ),

                'observationTypes' => $this->whenLoaded(
                    'observationTypes',
                    fn () => $this->observationTypes
                        ->map(fn ($type) => [
                            'id' => $type->getKey(),
                            'minimumSeverity' => $type->pivot->minimum_severity,
                        ])
                        ->values()
                        ->all()
                ),
            ],
        ];
    }
}