<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use App\Permissions\V1\Abilities;

class ReplacePlantationRequest extends BasePlantationRequest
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
            || $user->status !== 'active'
        ) {
            return false;
        }

        return $user->isOwner()
            || (
                $user->isCaretaker()
                && (string) $plantation->farmer_id
                    === (string) $user->getKey()
            );
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $rules = [
            'data' => [
                'required',
                'array:type,attributes,relationships',
            ],

            'data.type' => [
                'required',
                'in:plantation',
            ],

            'data.attributes' => [
                'required',
                'array:plantationName,locationDescription,areaSqm,plantingDate,expectedHarvestDate,status',
            ],

            'data.attributes.plantationName' => [
                'required',
                'string',
                'max:150',
            ],

            'data.attributes.locationDescription' => [
                'present',
                'nullable',
                'string',
            ],

            'data.attributes.areaSqm' => [
                'required',
                'numeric',
                'decimal:0,2',
                'gt:0',
                'max:9999999999.99',
            ],

            'data.attributes.plantingDate' => [
                'required',
                'date_format:Y-m-d',
            ],

            'data.attributes.expectedHarvestDate' => [
                'present',
                'nullable',
                'date_format:Y-m-d',
                'after_or_equal:data.attributes.plantingDate',
            ],

            'data.attributes.status' => [
                'required',
                'string',
                'in:active,completed,archived',
            ],

            'data.relationships' => [
                'required',
                'array:caretaker,variety',
            ],

            'data.relationships.caretaker' => [
                'required',
                'array:data',
            ],

            'data.relationships.caretaker.data' => [
                'required',
                'array:type,id',
            ],

            'data.relationships.caretaker.data.type' => [
                'required',
                'in:user',
            ],

            'data.relationships.caretaker.data.id' => [
                'required',
                'integer',
                Rule::exists('users', 'id')
                    ->where('status', 'active')
                    ->whereNull('deleted_at'),
            ],

            'data.relationships.variety' => [
                'required',
                'array:data',
            ],

            'data.relationships.variety.data' => [
                'required',
                'array:type,id',
            ],

            'data.relationships.variety.data.type' => [
                'required',
                'in:cropVariety',
            ],

            'data.relationships.variety.data.id' => [
                'required',
                'integer',
                Rule::exists('crop_varieties', 'variety_id'),
            ],
        ];
        $parent = $this->route('user');

        if ($parent instanceof User) {
            $rules['data.relationships.caretaker.data.id'][] =
                Rule::in([$parent->getKey()]);
        }

        return $rules;
    }

    /**
     * Configure the validator instance.
     */
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            /** @var User $user */
            $user = $this->user('api');

            $path = 'data.relationships.caretaker.data.id';
            $caretakerId = $this->input($path);

            if (
                ! $user->tokenCan(Abilities::ReplacePlantation)
                && (string) $caretakerId !== (string) $user->getKey()
            ) {
                $validator->errors()->add(
                    $path,
                    'You cannot assign your plantation to another caretaker.'
                );

                return;
            }

            $caretakerExists = User::query()
                ->whereKey($caretakerId)
                ->where('status', 'active')
                ->whereHas('role', function ($query) {
                    $query->where('role_name', 'caretaker');
                })
                ->exists();

            if (! $caretakerExists) {
                $validator->errors()->add(
                    $path,
                    'The selected user must be an active caretaker.'
                );
            }
        });
    }
}