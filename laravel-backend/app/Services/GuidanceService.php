<?php

namespace App\Services;

use App\Models\Guidance;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class GuidanceService
{
    /**
     * Save guidance and its links as an unpublished draft.
     */
    public function save(
        Guidance $guidance,
        array $attributes,
        array $relationships
    ): Guidance {
        return DB::transaction(function () use (
            $guidance,
            $attributes,
            $relationships
        ): Guidance {
            if ($guidance->exists) {
                $guidance = Guidance::query()
                    ->lockForUpdate()
                    ->findOrFail($guidance->getKey());
            }

            $guidance->fill($attributes);

            $guidance->is_active = false;
            $guidance->reviewed_by = null;
            $guidance->reviewed_at = null;

            $guidance->save();

            if (array_key_exists('diseaseClassIds', $relationships)) {
                $guidance->diseaseClasses()->sync(
                    $relationships['diseaseClassIds']
                );
            }

            if (array_key_exists('activityTypeIds', $relationships)) {
                $guidance->activityTypes()->sync(
                    $relationships['activityTypeIds']
                );
            }

            if (array_key_exists('observationTypes', $relationships)) {
                $links = [];

                foreach ($relationships['observationTypes'] as $item) {
                    $links[$item['id']] = [
                        'minimum_severity' => $item['minimumSeverity'],
                    ];
                }

                $guidance->observationTypes()->sync($links);
            }

            return $guidance->load([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ]);
        });
    }

    /**
     * Record the owner's review and publish the current entry.
     */
    public function publish(Guidance $guidance, User $reviewer): Guidance
    {
        return DB::transaction(function () use (
            $guidance,
            $reviewer
        ): Guidance {
            $guidance = Guidance::query()
                ->lockForUpdate()
                ->findOrFail($guidance->getKey());

            $guidance->reviewed_by = $reviewer->getKey();
            $guidance->reviewed_at = now();
            $guidance->is_active = true;

            $guidance->save();

            return $guidance->load([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ]);
        });
    }

    /**
     * Restore the entry as a draft requiring another review.
     */
    public function restore(Guidance $guidance): Guidance
    {
        return DB::transaction(function () use ($guidance): Guidance {
            $guidance = Guidance::onlyTrashed()
                ->lockForUpdate()
                ->findOrFail($guidance->getKey());

            $guidance->is_active = false;
            $guidance->reviewed_by = null;
            $guidance->reviewed_at = null;

            $guidance->restore();

            return $guidance->load([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ]);
        });
    }
}