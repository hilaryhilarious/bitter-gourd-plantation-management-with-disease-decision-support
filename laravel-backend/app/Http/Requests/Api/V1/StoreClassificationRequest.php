<?php

namespace App\Http\Requests\Api\V1;

use App\Models\Classification;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreClassificationRequest extends FormRequest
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

        return Gate::forUser($user)->allows(
            'store',
            [Classification::class, $plantation]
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
            'image' => [
                'bail',
                'required',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:10240',
            ],

            // Prediction and review fields are assigned by the server.
            'plantation_id' => ['prohibited'],
            'model_class_id' => ['prohibited'],
            'confidence_score' => ['prohibited'],
            'image_storage_path' => ['prohibited'],
            'classified_at' => ['prohibited'],
            'review_status' => ['prohibited'],
            'reviewed_by' => ['prohibited'],
            'reviewed_at' => ['prohibited'],
            'review_notes' => ['prohibited'],
        ];
    }

    /**
     * Get the custom validation messages.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'image.required' => 'Please upload a bitter-gourd leaf image.',
            'image.image' => 'The uploaded file must be a valid image.',
            'image.mimes' => 'Use a JPEG, PNG, or WebP image.',
            'image.max' => 'The image must not exceed 10 MB.',
        ];
    }
}