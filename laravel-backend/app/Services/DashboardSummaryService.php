<?php

namespace App\Services;

use App\Models\Activity;
use App\Models\Classification;
use App\Models\Harvest;
use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Support\Carbon;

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
                    ->where('status', 'active')
                    ->count(),

                'completed' => (clone $plantations)
                    ->where('status', 'completed')
                    ->count(),

                'archived' => (clone $plantations)
                    ->where('status', 'archived')
                    ->count(),
            ],

            'activities' => [
                'planned' => (clone $activities)
                    ->where('status', 'planned')
                    ->count(),

                'overdue' => (clone $activities)
                    ->where('status', 'planned')
                    ->where('scheduled_at', '<', now())
                    ->count(),

                'completed' => (clone $activities)
                    ->where('status', 'completed')
                    ->count(),

                'cancelled' => (clone $activities)
                    ->where('status', 'cancelled')
                    ->count(),
            ],

            'observations' => [
                'totalRecords' => (clone $observations)->count(),

                'highSeverityRecords' => (clone $observations)
                    ->where('severity', 'high')
                    ->count(),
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
                    ->where('review_status', 'pending')
                    ->count(),

                'reviewed' => (clone $classifications)
                    ->where('review_status', 'reviewed')
                    ->count(),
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

    /**
     * Build owner charts and totals without returning complete collections.
     *
     * The owner analytics controller verifies the owner's account and
     * required token abilities before calling this method.
     *
     * @param array<string, mixed> $filters
     * @return array<string, mixed>
     */
    public function forOwnerAnalytics(array $filters): array
    {
        $timezone = $filters['timezone'];
        $databaseTimezone = config('app.timezone', 'UTC');

        $from = ! empty($filters['from'])
            ? Carbon::parse($filters['from'], $timezone)
                ->startOfDay()
                ->setTimezone($databaseTimezone)
            : null;

        // Timestamp ranges end at the start of the following day.
        $until = ! empty($filters['to'])
            ? Carbon::parse($filters['to'], $timezone)
                ->addDay()
                ->startOfDay()
                ->setTimezone($databaseTimezone)
            : null;

        $choices = Plantation::query()
            ->select([
                'plantation_id',
                'plantation_name',
                'status',
            ])
            ->orderBy('plantation_name')
            ->get();

        $selectedId = isset($filters['plantation'])
            ? (string) $filters['plantation']
            : '';

        if ($selectedId !== '') {
            abort_unless(
                $choices->contains(
                    fn (Plantation $plantation): bool =>
                        (string) $plantation->getKey() === $selectedId
                ),
                404,
                'Plantation not found.'
            );
        }

        $plantations = Plantation::query();

        if ($selectedId !== '') {
            $plantations->whereKey($selectedId);
        }

        $plantationIds = (clone $plantations)
            ->select('plantation_id');

        $classifications = Classification::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $observations = Observation::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $activities = Activity::query()
            ->whereIn('plantation_id', clone $plantationIds);

        $harvests = Harvest::query()
            ->whereIn('plantation_id', clone $plantationIds);

        // Apply the selected reporting dates to timestamp fields.
        foreach ([
            [$classifications, 'classified_at'],
            [$observations, 'observed_at'],
            [$activities, 'scheduled_at'],
        ] as [$query, $column]) {
            if ($from !== null) {
                $query->where($column, '>=', $from);
            }

            if ($until !== null) {
                $query->where($column, '<', $until);
            }
        }

        // Harvest dates are date-only values.
        if (! empty($filters['from'])) {
            $harvests->where(
                'harvest_date',
                '>=',
                $filters['from']
            );
        }

        if (! empty($filters['to'])) {
            $harvests->where(
                'harvest_date',
                '<=',
                $filters['to']
            );
        }

        $activityCounts = (clone $activities)
            ->selectRaw('status, COUNT(*) AS record_count')
            ->groupBy('status')
            ->pluck('record_count', 'status');

        $activityTotal = (int) $activityCounts->sum();

        $statuses = collect([
            'planned',
            'completed',
            'cancelled',
        ])->map(fn (string $status): array => [
            'name' => $status,
            'value' => (int) ($activityCounts[$status] ?? 0),
        ])->values()->all();

        $classificationCount = (clone $classifications)->count();

        // Saved model labels identify classes across model versions.
        $labelCounts = (clone $classifications)
            ->leftJoin(
                'model_classes',
                'classifications.model_class_id',
                '=',
                'model_classes.model_class_id'
            )
            ->selectRaw(
                'model_classes.model_label, COUNT(*) AS record_count'
            )
            ->groupBy('model_classes.model_label')
            ->get();

        $classLabels = [
            'Downey mildew' => 'Downy Mildew',
            'Fresh leaf' => 'Healthy Leaf',
            'Fusarium wilt' => 'Fusarium Wilt',
            'Mosaic virus' => 'Mosaic Virus',
        ];

        $dist = collect($classLabels)
            ->map(function (
                string $displayName,
                string $modelLabel
            ) use ($labelCounts): array {
                return [
                    'name' => $displayName,
                    'value' => (int) $labelCounts
                        ->where('model_label', $modelLabel)
                        ->sum('record_count'),
                ];
            })
            ->values()
            ->all();

        $mappedCount = array_sum(
            array_column($dist, 'value')
        );

        if ($mappedCount < $classificationCount) {
            $dist[] = [
                'name' => 'Unmapped saved label',
                'value' => $classificationCount - $mappedCount,
            ];
        }

        $series = (clone $harvests)
            ->selectRaw(
                "DATE_FORMAT(harvest_date, '%Y-%m') AS month, "
                .'SUM(quantity_kg) AS quantity'
            )
            ->groupByRaw(
                "DATE_FORMAT(harvest_date, '%Y-%m')"
            )
            ->orderBy('month')
            ->get()
            ->map(fn ($row): array => [
                'month' => $row->month,
                'value' => (float) $row->quantity,
            ])
            ->all();

        $names = $choices->mapWithKeys(
            fn (Plantation $plantation): array => [
                (string) $plantation->getKey()
                    => $plantation->plantation_name,
            ]
        )->all();

        // Read at most four rows per module to find the latest four overall.
        $recent = collect();

        foreach ([
            [
                'query' => $classifications,
                'date' => 'classified_at',
                'kind' => 'classifications',
                'type' => 'Leaf analysis',
            ],
            [
                'query' => $observations,
                'date' => 'observed_at',
                'kind' => 'observations',
                'type' => 'Manual observation',
            ],
            [
                'query' => $activities,
                'date' => 'scheduled_at',
                'kind' => 'activities',
                'type' => 'Farm activity',
            ],
            [
                'query' => $harvests,
                'date' => 'harvest_date',
                'kind' => 'harvests',
                'type' => 'Harvest',
            ],
        ] as $module) {
            $query = clone $module['query'];

            if ($module['kind'] === 'classifications') {
                $query->with('modelClass.diseaseClass');
            }

            $records = $query
                ->orderByDesc($module['date'])
                ->orderByDesc(
                    $query->getModel()->getKeyName()
                )
                ->limit(4)
                ->get();

            foreach ($records as $record) {
                $value = $record->getAttribute($module['date']);

                if ($value === null) {
                    continue;
                }

                $date = Carbon::parse(
                    $value,
                    $databaseTimezone
                );

                $detail = match ($module['kind']) {
                    'classifications' =>
                        $record->modelClass?->diseaseClass?->class_name
                        ?? $record->modelClass?->model_label
                        ?? 'Saved analysis',

                    'observations' =>
                        ($record->severity ?? 'Unspecified')
                        .' severity',

                    'activities' => $record->status,

                    'harvests' => number_format(
                        (float) $record->quantity_kg,
                        3,
                        '.',
                        ''
                    ).' kg',
                };

                $recent->push([
                    'r' => [
                        'id' => (string) $record->getKey(),
                        '_plantation' => (string) $record->plantation_id,
                    ],

                    'kind' => $module['kind'],
                    'type' => $module['type'],

                    'date' => $module['kind'] === 'harvests'
                        ? $date->toDateString()
                        : $date->toIso8601String(),

                    'detail' => $detail,

                    '_sort' => $module['kind'] === 'harvests'
                        ? Carbon::parse(
                            $date->toDateString(),
                            $timezone
                        )->getTimestamp()
                        : $date->getTimestamp(),
                ]);
            }
        }

        $recent = $recent
            ->sortByDesc('_sort')
            ->take(4)
            ->map(function (array $row): array {
                unset($row['_sort']);

                return $row;
            })
            ->values()
            ->all();

        return [
            'plantations' => $choices->map(
                fn (Plantation $plantation): array => [
                    'id' => (string) $plantation->getKey(),

                    'attributes' => [
                        'plantationName' =>
                            $plantation->plantation_name,

                        'status' => $plantation->status,
                    ],
                ]
            )->all(),

            'names' => $names,

            // Current plantation status is independent of reporting dates.
            'active' => (clone $plantations)
                ->where('status', 'active')
                ->count(),

            'classificationCount' => $classificationCount,

            'activityCount' => $activityTotal,

            'pendingCount' => (clone $classifications)
                ->where('review_status', 'pending')
                ->count(),

            'highCount' => (clone $observations)
                ->where('severity', 'high')
                ->count(),

            'overdueCount' => (clone $activities)
                ->where('status', 'planned')
                ->where('scheduled_at', '<', now())
                ->count(),

            'kg' => (float) (clone $harvests)
                ->sum('quantity_kg'),

            'completion' => $activityTotal > 0
                ? (int) ($activityCounts['completed'] ?? 0)
                    / $activityTotal * 100
                : null,

            'dist' => $dist,
            'series' => $series,
            'statuses' => $statuses,
            'recent' => $recent,
        ];
    }
}