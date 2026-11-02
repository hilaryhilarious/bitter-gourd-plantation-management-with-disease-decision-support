<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Classification;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class ReviewClassificationRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user('api');
        $classification = $this->route('classification');

        return $user instanceof User
            && $classification instanceof Classification
            && Gate::forUser($user)->allows(
                'review',
                $classification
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
                'array:type,attributes',
            ],
            'data.type' => [
                'required',
                'in:classification',
            ],
            'data.attributes' => [
                'required',
                'array:reviewNotes',
            ],
            'data.attributes.reviewNotes' => [
                'required',
                'string',
                'max:5000',
            ],
        ];
    }
}