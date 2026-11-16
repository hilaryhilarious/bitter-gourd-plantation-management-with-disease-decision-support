<?php

namespace App\Services;

use App\Models\Classification;
use App\Models\Guidance;

class ClassificationGuidanceService
{
    /**
     * Select published guidance for one saved prediction.
     *
     * @return array<string, mixed>
     */
    public function forClassification(
        Classification $classification
    ): array {
        $classification->loadMissing([
            'modelClass.modelVersion',
            'modelClass.diseaseClass',
        ]);

        $mapping = $classification->modelClass;
        $version = $mapping?->modelVersion;
        $diseaseClass = $mapping?->diseaseClass;

        $threshold = $version?->review_threshold !== null
            ? (float) $version->review_threshold
            : null;

        $confidence = (float) $classification->confidence_score;

        $mappingAvailable = $mapping !== null
            && $version !== null
            && $diseaseClass !== null
            && $diseaseClass->is_active
            && $threshold !== null
            && $threshold >= 0
            && $threshold <= 1;

        $eligible = $mappingAvailable
            && $confidence >= $threshold;

        $query = Guidance::query()
            ->where('is_active', true)
            ->whereNotNull('reviewed_by')
            ->whereNotNull('reviewed_at')
            ->with([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ])
            ->where(function ($query) use (
                $eligible,
                $diseaseClass
            ): void {
                // General recommendations must not contain disease links.
                $query->where(function ($general): void {
                    $general
                        ->where('category', 'general')
                        ->whereDoesntHave('diseaseClasses')
                        ->whereDoesntHave('observationTypes')
                        ->whereDoesntHave('activityTypes');
                });

                if ($eligible) {
                    $query->orWhereHas(
                        'diseaseClasses',
                        function ($classes) use ($diseaseClass): void {
                            $classes->where(
                                'disease_classes.class_id',
                                $diseaseClass->getKey()
                            );
                        }
                    );
                }
            });

        $guidance = $query
            ->orderBy('category')
            ->orderBy('title')
            ->orderBy('guidance_id')
            ->get();

        $hasMatchingGuidance = $eligible
            && $guidance->contains(
                fn (Guidance $item): bool =>
                    $item->diseaseClasses->contains(
                        fn ($linkedClass): bool =>
                            (string) $linkedClass->getKey()
                            === (string) $diseaseClass->getKey()
                    )
            );

        if (! $mappingAvailable) {
            $status = 'mapping_unavailable';
            $message = 'Disease-specific guidance is unavailable because '
                .'the saved class or confidence threshold is unavailable.';
        } elseif (! $eligible) {
            $status = 'below_threshold';
            $message = 'This result is below the guidance threshold. '
                .'Retake a clearer leaf image or request a field review. '
                .'Disease-specific recommendations are withheld.';
        } elseif (! $hasMatchingGuidance) {
            $status = 'no_published_guidance';
            $message = 'No published recommendations are linked to this '
                .'predicted class yet. Available general guidance is shown below.';
        } else {
            $status = 'ready';
            $message = 'Published recommendations were selected automatically '
                .'for this saved prediction.';
        }

        return [
            'guidance' => $guidance,

            'context' => [
                'classificationId' => (string) $classification->getKey(),
                'plantationId' => (string) $classification->plantation_id,
                'displayName' => $diseaseClass?->class_name,
                'confidenceScore' => $confidence,
                'reviewThreshold' => $threshold,
                'diseaseGuidanceWithheld' => ! $eligible,
                'status' => $status,
                'message' => $message,
                'notice' => 'Guidance supports farm decisions. '
                    .'A prediction is not a confirmed diagnosis.',
            ],
        ];
    }
}