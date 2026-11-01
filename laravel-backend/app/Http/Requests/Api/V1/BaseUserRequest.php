<?php

namespace App\Http\Requests\Api\V1;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class BaseUserRequest extends FormRequest
{
    /**
     * Determine whether the actor can perform the requested action.
     */
    protected function canManage(string $ability): bool
    {
        $actor = $this->user('api');

        if (! $actor instanceof User) {
            return false;
        }

        $target = $this->route('user');

        return Gate::forUser($actor)->allows(
            $ability,
            $target instanceof User ? $target : User::class
        );
    }

    /**
     * Build rules for creation, replacement, or partial updates.
     *
     * @return array<string, mixed>
     */
    protected function userRules(string $operation): array
    {
        $partial = $operation === 'update';

        $required = $partial
            ? ['sometimes', 'required']
            : ['required'];

        $nullable = $partial
            ? ['sometimes', 'nullable']
            : ($operation === 'replace'
                ? ['present', 'nullable']
                : ['nullable']);

        $uniqueEmail = Rule::unique('users', 'email');

        $target = $this->route('user');

        if ($target instanceof User) {
            $uniqueEmail->ignore($target->getKey());
        }

        return [
            'data' => [
                'required',
                'array:type,attributes',
            ],

            'data.type' => [
                'sometimes', 'required', 'in:user',
            ],

            'data.attributes' => [
                'required',
                'array:name,email,password,municipality,contactNumber,status',
            ],

            'data.attributes.name' => [
                ...$required, 'string', 'max:150',
            ],

            'data.attributes.email' => [
                ...$required, 'email', 'max:150', $uniqueEmail,
            ],

            'data.attributes.password' => [
                ...$required, 'string', 'min:8', 'max:72',
            ],

            'data.attributes.municipality' => [
                ...$required, 'string', 'max:100',
            ],

            'data.attributes.contactNumber' => [
                ...$nullable, 'string', 'max:25',
            ],

            'data.attributes.status' => [
                ...$required, 'in:active,inactive',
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
            'data.attributes.name' => 'name',
            'data.attributes.email' => 'email',
            'data.attributes.password' => 'password',
            'data.attributes.municipality' => 'municipality',
            'data.attributes.contactNumber' => 'contact_number',
            'data.attributes.status' => 'status',
        ];

        $validated = $this->validated();
        $attributes = [];

        foreach ($map as $path => $column) {
            if (! Arr::has($validated, $path)) {
                continue;
            }

            $value = Arr::get($validated, $path);

            $attributes[$column] = $column === 'password'
                ? Hash::make($value)
                : $value;
        }

        return $attributes;
    }
}