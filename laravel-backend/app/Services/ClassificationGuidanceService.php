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
        Classification $classification,
        string $locale = 'en'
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
            && ($classification->inference_metadata['status'] ?? null) !== 'low_confidence'
            && $confidence >= $threshold;

        $alert = null;
        if ($eligible && in_array($mapping->model_label, [
            'Downey mildew', 'Fusarium wilt', 'Mosaic virus',
        ], true)) {
            $count = Classification::query()
                ->where('classifications.plantation_id', $classification->plantation_id)
                ->whereBetween('classifications.classified_at', [
                    $classification->classified_at->copy()->subDays(14),
                    $classification->classified_at,
                ])
                ->join('model_classes', 'model_classes.model_class_id', '=', 'classifications.model_class_id')
                ->join('model_versions', 'model_versions.model_id', '=', 'model_classes.model_id')
                ->where('model_classes.class_id', $diseaseClass->getKey())
                ->whereColumn('classifications.confidence_score', '>=', 'model_versions.review_threshold')
                ->where('classifications.inference_metadata->status', 'classified')
                ->count();

            if ($count >= 2) {
                $alert = [
                    'code' => 'repeated_disease_prediction',
                    'count' => $count,
                    'windowDays' => 14,
                    'message' => trans('leaf.spread_alert', ['count' => $count], $locale),
                ];
            }
        }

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
        } elseif (! $eligible) {
            $status = 'below_threshold';
        } elseif (! $hasMatchingGuidance) {
            $status = 'no_published_guidance';
        } else {
            $status = 'ready';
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
                'message' => trans('leaf.'.$status, [], $locale),
                'notice' => trans('leaf.notice', [], $locale),
                'diseaseAlert' => $alert,
                'language' => $locale,
            ],
        ];
    }
}