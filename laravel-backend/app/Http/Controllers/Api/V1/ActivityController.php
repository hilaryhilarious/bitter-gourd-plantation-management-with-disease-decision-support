<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\ActivityRequest;
use App\Http\Resources\V1\ActivityResource;
use App\Models\Activity;
use App\Models\ActivityType;
use App\Models\Plantation;
use Illuminate\Http\Request;

/**
 * @group Farm Activities
 *
 * Schedule and record plantation maintenance activities.
 */
class ActivityController extends APIController
{
    /**
     * List available activity types.
     */
    public function types()
    {
        return $this->ok(
            'Activity types retrieved',
            ActivityType::query()
                ->orderBy('activity_name')
                ->get()
        );
    }

    /**
     * Display a listing of the resource.
     *
     * @queryParam status string Filter by activity status. Example: planned
     * @queryParam page integer Page number. Example: 1
     */
    public function index(Request $request, Plantation $plantation)
    {
        abort_unless(
            $this->isAble('viewAny', [Activity::class, $plantation]),
            403
        );

        $data = $request->validate([
            'status' => [
                'sometimes',
                'required',
                'in:planned,completed,cancelled',
            ],
        ]);

        $query = $plantation->activities()
            ->with('activityType');

        if (isset($data['status'])) {
            $query->where('status', $data['status']);
        }

        return ActivityResource::collection(
            $query
                ->orderByDesc('scheduled_at')
                ->orderByDesc('activity_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(
        ActivityRequest $request,
        Plantation $plantation
    ) {
        $activity = $plantation->activities()->create(
            $request->mappedAttributes()
        );

        return new ActivityResource(
            $activity->load('activityType')
        );
    }

    /**
     * Display the specified resource.
     */
    public function show(
        Plantation $plantation,
        Activity $activity
    ) {
        abort_unless($this->isAble('view', $activity), 403);

        return new ActivityResource(
            $activity->load('activityType')
        );
    }

    /**
     * Update or replace the specified resource in storage.
     */
    public function update(
        ActivityRequest $request,
        Plantation $plantation,
        Activity $activity
    ) {
        $activity->update($request->mappedAttributes());

        return new ActivityResource(
            $activity->load('activityType')
        );
    }

    /**
     * Remove the specified resource from storage.
     *
     * Soft deletes the activity.
     */
    public function destroy(
        Plantation $plantation,
        Activity $activity
    ) {
        abort_unless($this->isAble('delete', $activity), 403);

        $activity->delete();

        return $this->ok('Activity successfully deleted');
    }

    /**
     * List deleted activities for a plantation.
     *
     * Owners only.
     */
    public function trash(Plantation $plantation)
    {
        $user = request()->user('api');

        abort_unless(
            $user->isOwner()
            && $user->tokenCan('activity:restore'),
            403
        );

        return ActivityResource::collection(
            $plantation->activities()
                ->onlyTrashed()
                ->with('activityType')
                ->orderByDesc('deleted_at')
                ->orderByDesc('activity_id')
                ->paginate(15)
        );
    }

    /**
     * Restore a deleted activity.
     *
     * Owners only.
     */
    public function restore(Plantation $plantation, string $id)
    {
        $activity = $plantation->activities()
            ->onlyTrashed()
            ->findOrFail($id);

        abort_unless($this->isAble('restore', $activity), 403);

        $activity->restore();

        return new ActivityResource(
            $activity->load('activityType')
        );
    }
}