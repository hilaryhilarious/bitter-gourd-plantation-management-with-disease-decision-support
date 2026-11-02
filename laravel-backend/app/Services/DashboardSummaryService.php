<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Classification;
use App\Models\Harvest;
use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;

class DashboardSummaryService
{
    /**
     * Build a summary for the user's accessible plantations.
     *
     * @return array<string, mixed>
     */
    public function forUser(User $user): array
    {
        $plantations = Plantation::query();

        if (! $user->isOwner()) {
            $plantations->where('farmer_id', $user->getKey());
        }

        $plantationIds = (clone $plantations)
            ->select('plantation_id');

        $activities = Activity::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $observations = Observation::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $harvests = Harvest::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $classifications = Classification::query()
            ->whereIn('plantation_id', clone $plantationIds);

        return [
            'scope' => $user->isOwner()
                ? 'allPlantations'
                : 'assignedPlantations',

            'plantations' => [
                'total' => (clone $plantations)->count(),
                'active' => (clone $plantations)
                    ->where('status', 'active')->count(),
                'completed' => (clone $plantations)
                    ->where('status', 'completed')->count(),
                'archived' => (clone $plantations)
                    ->where('status', 'archived')->count(),
            ],

            'activities' => [
                'planned' => (clone $activities)
                    ->where('status', 'planned')->count(),
                'overdue' => (clone $activities)
                    ->where('status', 'planned')
                    ->where('scheduled_at', '<', now())->count(),
                'completed' => (clone $activities)
                    ->where('status', 'completed')->count(),
                'cancelled' => (clone $activities)
                    ->where('status', 'cancelled')->count(),
            ],

            'observations' => [
                'totalRecords' => (clone $observations)->count(),
                'highSeverityRecords' => (clone $observations)
                    ->where('severity', 'high')->count(),
            ],

            'harvests' => [
                'totalRecords' => (clone $harvests)->count(),
                'totalQuantityKg' => number_format(
                    (float) (clone $harvests)->sum('quantity_kg'),
                    3,
                    '.',
                    ''
                ),
            ],

            'classifications' => [
                'total' => (clone $classifications)->count(),
                'pendingReview' => (clone $classifications)
                    ->where('review_status', 'pending')->count(),
                'reviewed' => (clone $classifications)
                    ->where('review_status', 'reviewed')->count(),
            ],

            'recentClassifications' => (clone $classifications)
                ->with([
                    'modelClass.modelVersion',
                    'modelClass.diseaseClass',
                ])
                ->orderByDesc('classified_at')
                ->orderByDesc('classification_id')
                ->limit(5)
                ->get(),
        ];
    }
}