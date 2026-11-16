<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Permissions\V1\Abilities;
use App\Services\DashboardSummaryService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * @group Dashboard
 *
 * @authenticated
 */
class OwnerAnalyticsController extends Controller
{
    /**
     * Return aggregated analytics for the owner dashboard.
     */
    public function __invoke(
        Request $request,
        DashboardSummaryService $service
    ): JsonResponse {
        $user = $request->user('api');

        abort_unless(
            $user instanceof User
                && ! $user->trashed()
                && $user->status === 'active'
                && $user->isOwner(),
            403
        );

        // Require the existing abilities for the returned analytics.
        foreach ([
            Abilities::ViewDashboard,
            Abilities::ViewClassification,
            Abilities::ViewObservation,
            Abilities::ViewActivity,
            Abilities::ViewHarvest,
        ] as $ability) {
            abort_unless($user->tokenCan($ability), 403);
        }

        $filters = $request->validate([
            'plantation' => [
                'nullable',
                'integer',
                'min:1',
            ],

            'from' => [
                'nullable',
                'required_with:to',
                'date_format:Y-m-d',
            ],

            'to' => [
                'nullable',
                'required_with:from',
                'date_format:Y-m-d',
                'after_or_equal:from',
            ],

            'timezone' => [
                'required',
                'timezone',
            ],
        ]);

        return response()->json([
            'data' => [
                'type' => 'ownerAnalytics',
                'attributes' => $service->forOwnerAnalytics(
                    $filters
                ),
            ],
        ]);
    }
}