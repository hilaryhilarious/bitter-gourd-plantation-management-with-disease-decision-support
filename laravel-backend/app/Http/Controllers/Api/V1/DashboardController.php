<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\Api\V1\ClassificationResource;
use App\Models\User;
use App\Services\DashboardSummaryService;
use Illuminate\Http\Request;

/**
 * @group Dashboard
 *
 * @authenticated
 */
class DashboardController extends Controller
{
    /**
     * Display the user's accessible farm summary.
     */
    public function __invoke(
        Request $request,
        DashboardSummaryService $service
    ) {
        $user = $request->user('api');

        abort_unless(
            $user instanceof User
                && ! $user->trashed()
                && $user->status === 'active'
                && ($user->isOwner() || $user->isCaretaker())
                && $user->tokenCan('dashboard:view'),
            403
        );

        $summary = $service->forUser($user);

        $canViewClassifications = $user->isOwner()
            ? $user->tokenCan('classification:view')
            : $user->tokenCan('classification:view-own');

        if ($canViewClassifications) {
            $summary['recentClassifications'] =
                ClassificationResource::collection(
                    $summary['recentClassifications']
                )->resolve($request);
        } else {
            unset(
                $summary['recentClassifications'],
                $summary['classifications']
            );
        }

        return response()->json([
            'data' => [
                'type' => 'dashboard',
                'attributes' => $summary,
            ],
        ]);
    }
}