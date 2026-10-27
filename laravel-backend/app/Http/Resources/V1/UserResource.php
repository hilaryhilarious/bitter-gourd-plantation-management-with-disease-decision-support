<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'type' => 'user',
            'id' => $this->getKey(),

            'attributes' => [
                'name' => $this->name,

                $this->mergeWhen(
                    $request->routeIs('caretakers.*'),
                    [
                        'createdAt' => $this->created_at?->toISOString(),
                        'updatedAt' => $this->updated_at?->toISOString(),
                    ]
                ),
            ],

            'includes' => PlantationResource::collection(
                $this->whenLoaded('plantations')
            ),

            'links' => [
                'self' => route('caretakers.show', [
                    'caretaker' => $this->getKey(),
                ]),
            ],
        ];
    }
}
