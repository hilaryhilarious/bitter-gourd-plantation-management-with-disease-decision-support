<?php

namespace App\Http\Requests\Api\V1;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;

class BasePlantationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return false;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            //
        ];
    }

    /**
     * Map validated request attributes to database columns.
     *
     * @return array<string, mixed>
     */
    public function mappedAttributes(array $otherAttributes = []): array
    {
        $attributeMap = array_merge([
            'data.attributes.plantationName' => 'plantation_name',
            'data.attributes.locationDescription' => 'location_description',
            'data.attributes.areaSqm' => 'area_sqm',
            'data.attributes.plantingDate' => 'planting_date',
            'data.attributes.expectedHarvestDate' => 'expected_harvest_date',
            'data.attributes.status' => 'status',
            'data.relationships.caretaker.data.id' => 'farmer_id',
            'data.relationships.variety.data.id' => 'variety_id',
        ], $otherAttributes);

        $validated = $this->validated();
        $attributes = [];

        foreach ($attributeMap as $path => $column) {
            if (Arr::has($validated, $path)) {
                $attributes[$column] = Arr::get($validated, $path);
            }
        }

        return $attributes;
    }

    /**
     * Get custom messages for validation errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'data.attributes.status.in' =>
                'The status must be active, completed, or archived.',

            'data.attributes.areaSqm.gt' =>
                'The plantation area must be greater than zero.',

            'data.attributes.expectedHarvestDate.after_or_equal' =>
                'The expected harvest date must be on or after the planting date.',
        ];
    }

    /**
     * Describe body parameters for API documentation.
     *
     * @return array<string, array<string, mixed>>
     */
    public function bodyParameters(): array
    {
        $parameters = [
            'data.type' => [
                'description' => 'The resource type.',
                'example' => 'plantation',
            ],

            'data.attributes.plantationName' => [
                'description' => 'The plantation name, up to 150 characters.',
                'example' => 'DEMO Ampalaya Plot',
            ],

            'data.attributes.locationDescription' => [
                'description' => 'The plantation location; may be null.',
                'example' => 'Demo plot in Gloria',
            ],

            'data.attributes.areaSqm' => [
                'description' => 'Area in square metres; greater than zero.',
                'example' => 250,
            ],

            'data.attributes.plantingDate' => [
                'description' => 'Planting date in YYYY-MM-DD format.',
                'example' => '2026-11-02',
            ],

            'data.attributes.expectedHarvestDate' => [
                'description' => 'Expected harvest date; may be null.',
                'example' => null,
            ],

            'data.attributes.status' => [
                'description' => 'active, completed, or archived.',
                'example' => 'active',
            ],

            'data.relationships.variety.data.type' => [
                'description' => 'The crop variety resource type.',
                'example' => 'cropVariety',
            ],

            'data.relationships.variety.data.id' => [
                'description' => 'An existing crop variety ID.',
                'example' => 1,
            ],
        ];

        if (! $this->routeIs('users.plantations.store')) {
            $parameters['data.relationships.caretaker.data.type'] = [
                'description' => 'The caretaker resource type.',
                'example' => 'user',
            ];

            $parameters['data.relationships.caretaker.data.id'] = [
                'description' => 'An active, non-deleted caretaker ID.',
                'example' => 1,
            ];
        }

        return $parameters;
    }
}