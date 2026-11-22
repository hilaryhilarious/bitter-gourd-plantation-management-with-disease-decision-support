<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Harvest;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;

class HarvestRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user('api');
        $plantation = $this->route('plantation');

        if (
            ! $user instanceof User
            || ! $plantation instanceof Plantation
        ) {
            return false;
        }

        if ($this->isMethod('POST')) {
            return Gate::forUser($user)->allows(
                'store',
                [Harvest::class, $plantation]
            );
        }

        $harvest = $this->route('harvest');

        if (! $harvest instanceof Harvest) {
            return false;
        }

        return Gate::forUser($user)->allows(
            $this->isMethod('PUT') ? 'replace' : 'update',
            $harvest
        );
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $partial = $this->isMethod('PATCH');

        $required = $partial
            ? ['sometimes', 'required']
            : ['required'];

        $nullable = $partial
            ? ['sometimes', 'nullable']
            : ($this->isMethod('PUT')
                ? ['present', 'nullable']
                : ['nullable']);

        return [
            'data' => [
                'required',
                'array:type,attributes',
            ],

            'data.type' => [
                'sometimes', 'required', 'in:harvest',
            ],

            'data.attributes' => [
                'required',
                'array:harvestDate,quantityKg,notes,batchId',
            ],

            'data.attributes.batchId' => [
                'sometimes',
                'nullable',
                'integer',
                Rule::exists('planting_batches', 'batch_id')
                    ->where('plantation_id', $this->route('plantation')?->getKey())
                    ->whereNull('deleted_at'),
            ],

            'data.attributes.harvestDate' => [
                ...$required,
                'date_format:Y-m-d',
            ],

            'data.attributes.quantityKg' => [
                ...$required,
                'numeric',
                'decimal:0,3',
                'gt:0',
                'max:999999999.999',
            ],

            'data.attributes.notes' => [
                ...$nullable,
                'string',
            ],
        ];
    }

    /**
     * Map validated input to database columns.
     *
     * @return array<string, mixed>
     */
    public function mappedAttributes(): array
    {
        $map = [
            'batchId' => 'batch_id',
            'harvestDate' => 'harvest_date',
            'quantityKg' => 'quantity_kg',
            'notes' => 'notes',
        ];

        $validated = $this->validated('data.attributes');
        $attributes = [];

        foreach ($map as $name => $column) {
            if (array_key_exists($name, $validated)) {
                $attributes[$column] = $validated[$name];
            }
        }

        return $attributes;
    }
}