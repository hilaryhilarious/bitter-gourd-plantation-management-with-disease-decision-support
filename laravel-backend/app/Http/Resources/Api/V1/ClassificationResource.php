<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

class ClassificationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $mapping = $this->modelClass;
        $version = $mapping?->modelVersion;
        $diseaseClass = $mapping?->diseaseClass;

        $threshold = $version?->review_threshold !== null
            ? (float) $version->review_threshold
            : null;

        $metadata = $this->inference_metadata ?? [];
        $lowConfidence = ($metadata['status'] ?? null) === 'low_confidence';
        $belowThreshold = $lowConfidence || $threshold === null
            || (float) $this->confidence_score < $threshold;

        return [
            'type' => 'classification',
            'id' => (string) $this->getKey(),

            'attributes' => [
                'modelLabel' => $mapping?->model_label,
                'displayName' => $diseaseClass?->class_name,
                'outputIndex' => $mapping !== null
                    ? (int) $mapping->output_index
                    : null,
                'confidenceScore' => (float) $this->confidence_score,
                'reviewThreshold' => $threshold,
                'belowThreshold' => $belowThreshold,
                'diseaseGuidanceWithheld' => $belowThreshold
                    || ! $diseaseClass?->is_active,
                'status' => $metadata['status'] ?? null,
                'retake' => $belowThreshold,
                'probabilities' => $metadata['probabilities'] ?? null,
                'validatorScore' => $metadata['validatorScore'] ?? null,
                'validatorVersion' => $metadata['validatorVersion'] ?? null,
                'inferenceMs' => $metadata['inferenceMs'] ?? null,
                'reviewStatus' => $this->review_status,
                'reviewedBy' => $this->reviewed_by !== null
                    ? (string) $this->reviewed_by
                    : null,
                'reviewedAt' => $this->reviewed_at !== null
                    ? Carbon::parse($this->reviewed_at)->toIso8601String()
                    : null,
                'reviewNotes' => $this->review_notes,
                'classifiedAt' => Carbon::parse(
                    $this->classified_at
                )->toIso8601String(),
            ],

            'relationships' => [
                'plantation' => [
                    'data' => [
                        'type' => 'plantation',
                        'id' => (string) $this->plantation_id,
                    ],
                ],
                'modelVersion' => [
                    'data' => $version !== null ? [
                        'type' => 'modelVersion',
                        'id' => (string) $version->getKey(),
                    ] : null,
                ],
            ],

            'links' => [
                'self' => route('plantations.classifications.show', [
                    'plantation' => $this->plantation_id,
                    'classification' => $this->getKey(),
                ]),
                'image' => route('plantations.classifications.image', [
                    'plantation' => $this->plantation_id,
                    'classification' => $this->getKey(),
                ]),
            ],
        ];
    }
}