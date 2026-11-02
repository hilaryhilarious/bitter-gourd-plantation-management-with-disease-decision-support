<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Activity;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Validator;

class ActivityRequest extends FormRequest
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
                [Activity::class, $plantation]
            );
        }

        $activity = $this->route('activity');

        if (! $activity instanceof Activity) {
            return false;
        }

        return Gate::forUser($user)->allows(
            $this->isMethod('PUT') ? 'replace' : 'update',
            $activity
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
                'sometimes', 'required', 'in:activity',
            ],

            'data.attributes' => [
                'required',
                'array:activityTypeId,scheduledAt,completedAt,status,notes',
            ],

            'data.attributes.activityTypeId' => [
                ...$required,
                'integer',
                'exists:activity_types,activity_type_id',
            ],

            'data.attributes.scheduledAt' => [
                ...$required,
                'date_format:Y-m-d H:i:s',
            ],

            'data.attributes.completedAt' => [
                ...$nullable,
                'date_format:Y-m-d H:i:s',
            ],

            'data.attributes.status' => [
                ...$required,
                'in:planned,completed,cancelled',
            ],

            'data.attributes.notes' => [
                ...$nullable,
                'string',
            ],
        ];
    }

    /**
     * Validate the final activity status and completion time.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $activity = $this->route('activity');
            $attributes = $this->input('data.attributes', []);

            $status = Arr::get(
                $attributes,
                'status',
                $activity instanceof Activity ? $activity->status : null
            );

            $completedAt = Arr::get(
                $attributes,
                'completedAt',
                $activity instanceof Activity
                    ? $activity->completed_at
                    : null
            );

            if ($status === 'completed' && $completedAt === null) {
                $validator->errors()->add(
                    'data.attributes.completedAt',
                    'A completed activity requires a completion time.'
                );
            }

            if (
                in_array($status, ['planned', 'cancelled'], true)
                && $completedAt !== null
            ) {
                $validator->errors()->add(
                    'data.attributes.completedAt',
                    'Planned or cancelled activities must have a null completion time.'
                );
            }
        });
    }

    /**
     * Map validated input to database columns.
     *
     * @return array<string, mixed>
     */
    public function mappedAttributes(): array
    {
        $map = [
            'activityTypeId' => 'activity_type_id',
            'scheduledAt' => 'scheduled_at',
            'completedAt' => 'completed_at',
            'status' => 'status',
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