<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Classification;
use App\Models\Harvest;
use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;
use App\Permissions\V1\Abilities;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * @group Plantation Monitoring
 *
 * @authenticated
 */
class MonitoringRecordsController extends Controller
{
    /**
     * List accessible analyses, observations, activities, and harvests.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user('api');

        abort_unless(
            $user instanceof User
                && ! $user->trashed()
                && $user->status === 'active'
                && ($user->isOwner() || $user->isCaretaker()),
            403
        );

        $requiredAbilities = $user->isOwner()
            ? [
                Abilities::ViewClassification,
                Abilities::ViewObservation,
                Abilities::ViewActivity,
                Abilities::ViewHarvest,
            ]
            : [
                Abilities::ViewOwnClassification,
                Abilities::ViewOwnObservation,
                Abilities::ViewOwnActivity,
                Abilities::ViewOwnHarvest,
            ];

        foreach ($requiredAbilities as $ability) {
            abort_unless($user->tokenCan($ability), 403);
        }

        $filters = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:150'],
            'plantation_id' => ['nullable', 'integer', 'min:1'],
        ]);

        $plantations = Plantation::query();

        if (! $user->isOwner()) {
            $plantations->where('farmer_id', $user->getKey());
        }

        if (! empty($filters['plantation_id'])) {
            abort_unless(
                (clone $plantations)
                    ->whereKey($filters['plantation_id'])
                    ->exists(),
                404,
                'Plantation not found.'
            );

            $plantations->whereKey($filters['plantation_id']);
        }

        $plantationIds = (clone $plantations)
            ->select('plantation_id');

        /**
         * Apply the accessible plantation scope and shared display fields.
         * Eloquent retains each model's soft-delete scope where applicable.
         */
        $scope = function (
            Builder $query,
            string $table
        ) use ($plantationIds): Builder {
            return $query
                ->whereIn(
                    $table.'.plantation_id',
                    clone $plantationIds
                )
                ->join(
                    'plantations as p',
                    $table.'.plantation_id',
                    '=',
                    'p.plantation_id'
                )
                ->leftJoin(
                    'users as caretaker',
                    'p.farmer_id',
                    '=',
                    'caretaker.id'
                );
        };

        $classifications = $scope(
            Classification::query(),
            'classifications'
        )
            ->leftJoin(
                'model_classes as mc',
                'classifications.model_class_id',
                '=',
                'mc.model_class_id'
            )
            ->leftJoin(
                'disease_classes as dc',
                'mc.class_id',
                '=',
                'dc.class_id'
            )
            ->selectRaw(
                "'classification' AS record_type,
                classifications.classification_id AS record_id,
                classifications.classified_at AS recorded_at,
                p.plantation_id AS plantation_id,
                p.plantation_name AS plantation_name,
                caretaker.name AS caretaker_name,
                COALESCE(
                    dc.class_name,
                    mc.model_label,
                    'Saved analysis'
                ) AS detail"
            )
            ->toBase();

        $observations = $scope(
            Observation::query(),
            'observations'
        )
            ->selectRaw(
                "'observation' AS record_type,
                observations.observation_id AS record_id,
                observations.observed_at AS recorded_at,
                p.plantation_id AS plantation_id,
                p.plantation_name AS plantation_name,
                caretaker.name AS caretaker_name,
                CONCAT(
                    COALESCE(observations.severity, 'Unspecified'),
                    ' severity'
                ) AS detail"
            )
            ->toBase();

        $activities = $scope(
            Activity::query(),
            'activities'
        )
            ->selectRaw(
                "'activity' AS record_type,
                activities.activity_id AS record_id,
                activities.scheduled_at AS recorded_at,
                p.plantation_id AS plantation_id,
                p.plantation_name AS plantation_name,
                caretaker.name AS caretaker_name,
                COALESCE(activities.status, 'Unspecified') AS detail"
            )
            ->toBase();

        $harvests = $scope(
            Harvest::query(),
            'harvests'
        )
            ->selectRaw(
                "'harvest' AS record_type,
                harvests.harvest_id AS record_id,
                harvests.harvest_date AS recorded_at,
                p.plantation_id AS plantation_id,
                p.plantation_name AS plantation_name,
                caretaker.name AS caretaker_name,
                CONCAT(
                    CAST(harvests.quantity_kg AS CHAR),
                    ' kg'
                ) AS detail"
            )
            ->toBase();

        $combined = $classifications
            ->unionAll($observations)
            ->unionAll($activities)
            ->unionAll($harvests);

        $records = DB::query()
            ->fromSub($combined, 'field_records');

        $search = trim($filters['search'] ?? '');

        if ($search !== '') {
            $records->where(function ($query) use ($search) {
                $pattern = '%'.$search.'%';

                $query
                    ->where('plantation_name', 'like', $pattern)
                    ->orWhere('caretaker_name', 'like', $pattern)
                    ->orWhere('record_type', 'like', $pattern)
                    ->orWhere('detail', 'like', $pattern);
            });
        }

        $page = $records
            ->orderByDesc('recorded_at')
            ->orderBy('record_type')
            ->orderByDesc('record_id')
            ->paginate(15)
            ->withQueryString();

        $page->through(function ($record): array {
            $recordedAt = null;

            if ($record->recorded_at !== null) {
                $date = Carbon::parse($record->recorded_at);

                $recordedAt = $record->record_type === 'harvest'
                    ? $date->toDateString()
                    : $date->toIso8601String();
            }

            return [
                'id' => (string) $record->record_id,
                'recordType' => $record->record_type,
                'recordedAt' => $recordedAt,
                'plantationId' => (string) $record->plantation_id,
                'plantationName' => $record->plantation_name,
                'caretakerName' => $record->caretaker_name,
                'detail' => $record->detail,
            ];
        });

        return response()->json([
            'data' => $page->items(),

            'links' => [
                'first' => $page->url(1),
                'last' => $page->url($page->lastPage()),
                'prev' => $page->previousPageUrl(),
                'next' => $page->nextPageUrl(),
            ],

            'meta' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
                'from' => $page->firstItem(),
                'to' => $page->lastItem(),
            ],
        ]);
    }
}