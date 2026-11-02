<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class ObservationRequest extends FormRequest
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
                [Observation::class, $plantation]
            );
        }

        $observation = $this->route('observation');

        if (! $observation instanceof Observation) {
            return false;
        }

        return Gate::forUser($user)->allows(
            $this->isMethod('PUT') ? 'replace' : 'update',
            $observation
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
                'sometimes', 'required', 'in:observation',
            ],

            'data.attributes' => [
                'required',
                'array:observationTypeId,severity,affectedAreaDescription,observedAt,notes,actionTaken',
            ],

            'data.attributes.observationTypeId' => [
                ...$required,
                'integer',
                'exists:observation_types,observation_type_id',
            ],

            'data.attributes.severity' => [
                ...$required,
                'in:low,moderate,high',
            ],

            'data.attributes.affectedAreaDescription' => [
                ...$nullable,
                'string',
                'max:255',
            ],

            'data.attributes.observedAt' => [
                ...$required,
                'date_format:Y-m-d H:i:s',
            ],

            'data.attributes.notes' => [
                ...$nullable,
                'string',
            ],

            'data.attributes.actionTaken' => [
                ...$nullable,
                'string',
            ],
        ];
    }

    /**
     * Map validated observation fields to database columns.
     *
     * @return array<string, mixed>
     */
    public function mappedAttributes(): array
    {
        $map = [
            'observationTypeId' => 'observation_type_id',
            'severity' => 'severity',
            'affectedAreaDescription' => 'affected_area_description',
            'observedAt' => 'observed_at',
            'notes' => 'notes',
            'actionTaken' => 'action_taken',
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