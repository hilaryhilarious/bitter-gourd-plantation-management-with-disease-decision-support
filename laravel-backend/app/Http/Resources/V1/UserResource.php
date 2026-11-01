<?php

namespace App\Http\Resources\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class UserResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $management = $request->routeIs([
            'users.index',
            'users.show',
            'users.store',
            'users.replace',
            'users.update',
        ]);

        return [
            'type' => 'user',
            'id' => $this->getKey(),

            'attributes' => [
                'name' => $this->name,

                $this->mergeWhen($management, [
                    'email' => $this->email,
                    'municipality' => $this->municipality,
                    'contactNumber' => $this->contact_number,
                    'status' => $this->status,
                    'roleId' => $this->role_id,
                ]),

                $this->mergeWhen(
                    $management || $request->routeIs('caretakers.*'),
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
                'self' => $management
                    ? route('users.show', [
                        'user' => $this->getKey(),
                    ])
                    : route('caretakers.show', [
                        'caretaker' => $this->getKey(),
                    ]),
            ],
        ];
    }
}