<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Support\Arr;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdatePlantationRequest extends BasePlantationRequest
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
        return [
            'data' => [
                'required',
                'array:type,attributes,relationships',
            ],

            'data.type' => ['sometimes', 'required', 'in:plantation'],

            'data.attributes' => [
                'sometimes',
                'required',
                'array:plantationName,locationDescription,areaSqm,plantingDate,expectedHarvestDate,status',
            ],

            'data.attributes.plantationName' => [
                'sometimes', 'required', 'string', 'max:150',
            ],

            'data.attributes.locationDescription' => [
                'sometimes', 'nullable', 'string',
            ],

            'data.attributes.areaSqm' => [
                'sometimes',
                'required',
                'numeric',
                'decimal:0,2',
                'gt:0',
                'max:9999999999.99',
            ],

            'data.attributes.plantingDate' => [
                'sometimes', 'required', 'date_format:Y-m-d',
            ],

            'data.attributes.expectedHarvestDate' => [
                'sometimes', 'nullable', 'date_format:Y-m-d',
            ],

            'data.attributes.status' => [
                'sometimes',
                'required',
                'string',
                'in:active,completed,archived',
            ],

            'data.relationships' => [
                'sometimes', 'required', 'array:caretaker,variety',
            ],

            'data.relationships.caretaker' => [
                'sometimes', 'required', 'array:data',
            ],

            'data.relationships.caretaker.data' => [
                'required_with:data.relationships.caretaker',
                'array:type,id',
            ],

            'data.relationships.caretaker.data.type' => [
                'sometimes', 'required', 'in:user',
            ],

            'data.relationships.caretaker.data.id' => [
                'required_with:data.relationships.caretaker',
                'integer',
                Rule::exists('users', 'id')->where('status', 'active'),
            ],

            'data.relationships.variety' => [
                'sometimes', 'required', 'array:data',
            ],

            'data.relationships.variety.data' => [
                'required_with:data.relationships.variety',
                'array:type,id',
            ],

            'data.relationships.variety.data.type' => [
                'sometimes', 'required', 'in:cropVariety',
            ],

            'data.relationships.variety.data.id' => [
                'required_with:data.relationships.variety',
                'integer',
                Rule::exists('crop_varieties', 'variety_id'),
            ],
        ];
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

            /** @var Plantation $plantation */
            $plantation = $this->route('plantation');

            $input = $this->all();
            $plantingPath = 'data.attributes.plantingDate';
            $harvestPath = 'data.attributes.expectedHarvestDate';

            // Compare the final dates, including values left unchanged.
            $plantingDate = Arr::has($input, $plantingPath)
                ? Arr::get($input, $plantingPath)
                : $plantation->planting_date?->toDateString();

            $harvestDate = Arr::has($input, $harvestPath)
                ? Arr::get($input, $harvestPath)
                : $plantation->expected_harvest_date?->toDateString();

            if ($harvestDate !== null && $harvestDate < $plantingDate) {
                $validator->errors()->add(
                    $harvestPath,
                    'The expected harvest date must be on or after the planting date.'
                );
            }

            $caretakerPath = 'data.relationships.caretaker.data.id';

            if (! Arr::has($input, $caretakerPath)) {
                return;
            }

            /** @var User $user */
            $user = $this->user('api');

            $caretakerId = Arr::get($input, $caretakerPath);

            if (
                ! $user->isOwner()
                && (string) $caretakerId !== (string) $user->getKey()
            ) {
                $validator->errors()->add(
                    $caretakerPath,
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
                    $caretakerPath,
                    'The selected user must be an active caretaker.'
                );
            }
        });
    }
}