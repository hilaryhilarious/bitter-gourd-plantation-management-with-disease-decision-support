<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Guidance;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Validator;

class GuidanceRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user('api');

        if (! $user instanceof User) {
            return false;
        }

        if ($this->isMethod('POST')) {
            return Gate::forUser($user)->allows(
                'store',
                Guidance::class
            );
        }

        $guidance = $this->route('guidance');

        if (! $guidance instanceof Guidance) {
            return false;
        }

        return Gate::forUser($user)->allows(
            $this->isMethod('PUT') ? 'replace' : 'update',
            $guidance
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

        $links = $this->isMethod('PUT')
            ? ['present']
            : ['sometimes'];

        return [
            'data' => [
                'required',
                'array:type,attributes,relationships',
            ],

            'data.type' => [
                'sometimes', 'required', 'in:guidance',
            ],

            'data.attributes' => [
                ...$required,
                'array:title,category,guidanceText,sourceReference',
            ],

            'data.attributes.title' => [
                ...$required,
                'string',
                'max:150',
            ],

            'data.attributes.category' => [
                ...$required,
                'in:general,disease,pest,plant_health,maintenance,harvest',
            ],

            'data.attributes.guidanceText' => [
                ...$required,
                'string',
            ],

            'data.attributes.sourceReference' => [
                ...$required,
                'string',
            ],

            'data.relationships' => [
                ...$links,
                'array:diseaseClassIds,observationTypes,activityTypeIds',
            ],

            'data.relationships.diseaseClassIds' => [
                ...$links,
                'array',
                'list',
            ],

            'data.relationships.diseaseClassIds.*' => [
                'required',
                'integer',
                'distinct',
                'exists:disease_classes,class_id',
            ],

            'data.relationships.activityTypeIds' => [
                ...$links,
                'array',
                'list',
            ],

            'data.relationships.activityTypeIds.*' => [
                'required',
                'integer',
                'distinct',
                'exists:activity_types,activity_type_id',
            ],

            'data.relationships.observationTypes' => [
                ...$links,
                'array',
                'list',
            ],

            'data.relationships.observationTypes.*' => [
                'required',
                'array:id,minimumSeverity',
            ],

            'data.relationships.observationTypes.*.id' => [
                'required',
                'integer',
                'distinct',
                'exists:observation_types,observation_type_id',
            ],

            'data.relationships.observationTypes.*.minimumSeverity' => [
                'required',
                'in:low,moderate,high',
            ],
        ];
    }

    /**
     * Reject requests without an editable field or relationship.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            if (
                ! $this->input('data.attributes', [])
                && ! $this->input('data.relationships', [])
            ) {
                $validator->errors()->add(
                    'data',
                    'Send at least one editable field or relationship.'
                );
            }
        });
    }

    /**
     * Map validated attributes to database columns.
     *
     * @return array<string, mixed>
     */
    public function mappedAttributes(): array
    {
        $map = [
            'title' => 'title',
            'category' => 'category',
            'guidanceText' => 'guidance_text',
            'sourceReference' => 'source_reference',
        ];

        $validated = $this->validated('data.attributes', []);
        $attributes = [];

        foreach ($map as $name => $column) {
            if (array_key_exists($name, $validated)) {
                $attributes[$column] = $validated[$name];
            }
        }

        return $attributes;
    }
}