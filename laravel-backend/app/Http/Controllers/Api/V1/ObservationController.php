<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\ObservationRequest;
use App\Http\Resources\V1\ObservationResource;
use App\Models\Observation;
use App\Models\ObservationType;
use App\Models\Plantation;

 /**
  * @group Observations
  *
  * Record manual pest and plant-health observations.
  */
class ObservationController extends APIController
{
    /**
     * List available observation types.
     */
    public function types()
    {
        return $this->ok(
            'Observation types retrieved',
            ObservationType::query()
                ->orderBy('category')
                ->orderBy('observation_name')
                ->get()
        );
    }

    /**
     * Display a listing of the resource.
     *
     * @queryParam page integer Page number. Example: 1
     */
    public function index(Plantation $plantation)
    {
        abort_unless(
            $this->isAble(
                'viewAny',
                [Observation::class, $plantation]
            ),
            403
        );

        return ObservationResource::collection(
            $plantation->observations()
                ->with('observationType')
                ->orderByDesc('observed_at')
                ->orderByDesc('observation_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(
        ObservationRequest $request,
        Plantation $plantation
    ) {
        $observation = $plantation->observations()->create(
            $request->mappedAttributes()
        );

        return new ObservationResource(
            $observation->load('observationType')
        );
    }

    /**
     * Display the specified resource.
     */
    public function show(
        Plantation $plantation,
        Observation $observation
    ) {
        abort_unless($this->isAble('view', $observation), 403);

        return new ObservationResource(
            $observation->load('observationType')
        );
    }

    /**
     * Update or replace the specified resource in storage.
     */
    public function update(
        ObservationRequest $request,
        Plantation $plantation,
        Observation $observation
    ) {
        $observation->update($request->mappedAttributes());

        return new ObservationResource(
            $observation->load('observationType')
        );
    }

    /**
     * Remove the specified resource from storage.
     *
     * Soft deletes the observation.
     */
    public function destroy(
        Plantation $plantation,
        Observation $observation
    ) {
        abort_unless($this->isAble('delete', $observation), 403);

        $observation->delete();

        return $this->ok('Observation successfully deleted');
    }

    /**
     * List deleted observations for a plantation.
     *
     * Owners only.
     */
    public function trash(Plantation $plantation)
    {
        $user = request()->user('api');

        abort_unless(
            $user->isOwner()
            && $user->tokenCan('observation:restore'),
            403
        );

        return ObservationResource::collection(
            $plantation->observations()
                ->onlyTrashed()
                ->with('observationType')
                ->orderByDesc('deleted_at')
                ->orderByDesc('observation_id')
                ->paginate(15)
        );
    }

    /**
     * Restore a deleted observation.
     *
     * Owners only.
     */
    public function restore(Plantation $plantation, string $id)
    {
        $observation = $plantation->observations()
            ->onlyTrashed()
            ->findOrFail($id);

        abort_unless(
            $this->isAble('restore', $observation),
            403
        );

        $observation->restore();

        return new ObservationResource(
            $observation->load('observationType')
        );
    }
}