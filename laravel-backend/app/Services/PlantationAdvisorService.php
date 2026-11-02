<?php

namespace App\Services;

use App\Models\Guidance;
use App\Models\Observation;
use App\Models\Plantation;

class PlantationAdvisorService
{
    /**
     * Select reviewed guidance matching the plantation's records.
     *
     * @return array<string, mixed>
     */
    public function forPlantation(Plantation $plantation): array
    {
        $classification = $plantation->classifications()
            ->with([
                'modelClass.modelVersion',
                'modelClass.diseaseClass',
            ])
            ->orderByDesc('classified_at')
            ->orderByDesc('classification_id')
            ->first();

        $mapping = $classification?->modelClass;
        $modelVersion = $mapping?->modelVersion;
        $diseaseClass = $mapping?->diseaseClass;

        $diseaseClassId = null;
        $diseaseGuidanceWithheld = false;

        if ($classification !== null) {
            $eligible = $modelVersion !== null
                && $diseaseClass !== null
                && $diseaseClass->is_active
                && (float) $classification->confidence_score
                    >= (float) $modelVersion->review_threshold;

            if ($eligible) {
                $diseaseClassId = $mapping->class_id;
            } else {
                $diseaseGuidanceWithheld = true;
            }
        }

        $observations = $this->latestObservations($plantation);

        $plannedActivityTypeIds = $plantation->activities()
            ->where('status', 'planned')
            ->distinct()
            ->pluck('activity_type_id')
            ->all();

        $severityLevels = [
            'low' => ['low'],
            'moderate' => ['low', 'moderate'],
            'high' => ['low', 'moderate', 'high'],
        ];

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
                $diseaseClassId,
                $observations,
                $plannedActivityTypeIds,
                $severityLevels
            ): void {
                $query->where('category', 'general');

                if ($diseaseClassId !== null) {
                    $query->orWhereHas(
                        'diseaseClasses',
                        function ($classes) use ($diseaseClassId): void {
                            $classes->where(
                                'disease_classes.class_id',
                                $diseaseClassId
                            );
                        }
                    );
                }

                foreach ($observations as $observation) {
                    $query->orWhereHas(
                        'observationTypes',
                        function ($types) use (
                            $observation,
                            $severityLevels
                        ): void {
                            $types->where(
                                'observation_types.observation_type_id',
                                $observation->observation_type_id
                            )->whereIn(
                                'observation_guidance.minimum_severity',
                                $severityLevels[$observation->severity]
                            );
                        }
                    );
                }

                if ($plannedActivityTypeIds !== []) {
                    $query->orWhereHas(
                        'activityTypes',
                        function ($types) use (
                            $plannedActivityTypeIds
                        ): void {
                            $types->whereIn(
                                'activity_types.activity_type_id',
                                $plannedActivityTypeIds
                            );
                        }
                    );
                }
            });

        return [
            'guidance' => $query
                ->orderBy('category')
                ->orderBy('title')
                ->orderBy('guidance_id')
                ->paginate(15)
                ->withQueryString(),

            'context' => [
                'plantationId' => $plantation->getKey(),

                'classificationId' => $classification?->getKey(),

                'classificationReviewStatus' =>
                    $classification?->review_status,

                'confidenceScore' =>
                    $classification?->confidence_score,

                'reviewThreshold' =>
                    $modelVersion?->review_threshold,

                'diseaseGuidanceWithheld' =>
                    $diseaseGuidanceWithheld,

                'observations' => $observations
                    ->map(fn ($observation) => [
                        'id' => $observation->getKey(),
                        'observationTypeId' =>
                            $observation->observation_type_id,
                        'severity' => $observation->severity,
                        'observedAt' =>
                            $observation->observed_at?->toISOString(),
                    ])
                    ->values()
                    ->all(),

                'plannedActivityTypeIds' =>
                    $plannedActivityTypeIds,

                'notice' =>
                    'Guidance supports farm decisions. A model prediction is not a confirmed diagnosis.',
            ],
        ];
    }

    /**
     * Get the latest non-deleted observation for each observation type.
     */
    private function latestObservations(Plantation $plantation)
    {
        return Observation::query()
            ->where('plantation_id', $plantation->getKey())
            ->whereNotExists(function ($query): void {
                $query->selectRaw('1')
                    ->from('observations as newer')
                    ->whereNull('newer.deleted_at')
                    ->whereColumn(
                        'newer.plantation_id',
                        'observations.plantation_id'
                    )
                    ->whereColumn(
                        'newer.observation_type_id',
                        'observations.observation_type_id'
                    )
                    ->where(function ($query): void {
                        $query->whereColumn(
                            'newer.observed_at',
                            '>',
                            'observations.observed_at'
                        )->orWhere(function ($query): void {
                            $query->whereColumn(
                                'newer.observed_at',
                                '=',
                                'observations.observed_at'
                            )->whereColumn(
                                'newer.observation_id',
                                '>',
                                'observations.observation_id'
                            );
                        });
                    });
            })
            ->orderBy('observation_type_id')
            ->get();
    }
}