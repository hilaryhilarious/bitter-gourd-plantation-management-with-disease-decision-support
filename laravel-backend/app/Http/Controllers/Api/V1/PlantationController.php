<?php

namespace App\Http\Controllers\Api\V1;


use App\Models\Plantation;
use App\Models\User;
use Illuminate\Http\Request;
use App\Http\Filters\V1\PlantationFilter;
use App\Http\Resources\V1\PlantationResource;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use App\Http\Requests\Api\V1\StorePlantationRequest;
use Illuminate\Database\QueryException;
use App\Http\Requests\Api\V1\ReplacePlantationRequest;
use App\Http\Requests\Api\V1\UpdatePlantationRequest;

/**
 * * @group Plantations
*
* Manage plantations accessible to the authenticated owner or caretaker.
*/
class PlantationController extends APIController
{
    /**
     * List plantations.
     *
     * Owners can view all plantations. Caretakers see their own plantations.
     *
     * @queryParam status string Filter by one or more statuses. Example: active,completed
     * @queryParam plantationName string Filter by name. Use * as a wildcard. Example: *DEMO*
     * @queryParam createdAt string A date or inclusive date range. Example: 2026-11-01,2026-11-30
     * @queryParam updatedAt string A date or inclusive date range. Example: 2026-11-01,2026-11-30
     * @queryParam sort string Sort by plantationName, status, areaSqm, plantingDate, expectedHarvestDate, createdAt, updatedAt, or id. Prefix with - for descending. Example: -createdAt
     * @queryParam include string Include caretaker details. Example: caretaker
     * @queryParam page integer The page number. Example: 1
     */
    public function index(Request $request,  PlantationFilter $filters): AnonymousResourceCollection
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $query = Plantation::query();

        if (! $user->isOwner()) {
            $query->where('farmer_id', $user->getKey());
        }

        return PlantationResource::collection(
            $query
                ->filter($filters)
                ->orderByDesc('plantation_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StorePlantationRequest $request)
    {
        if ($this->isAble('store', Plantation::class)) {
            return new PlantationResource(
                Plantation::create($request->mappedAttributes())
            );
        }

        return $this->notAuthorized(
            'You are not authorized to create plantations.'
        );
    }

    /**
     * Get a plantation.
     *
     * Returns a plantation accessible to the authenticated account.
     *
     * @queryParam include string Include caretaker details. Example: caretaker
     */
    public function show(Request $request,Plantation $plantation): PlantationResource 
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $canView = $user->isOwner()
            || (string) $plantation->farmer_id === (string) $user->getKey();

        abort_unless($canView, 404);

        if ($this->include('caretaker')) {
            $plantation->load('caretaker');
        }

        return new PlantationResource($plantation);
    }

    /**
     * Update a plantation.
     *
     * PATCH changes only submitted fields.
     * Caretakers cannot submit caretaker reassignment.
     */
    public function update(
        UpdatePlantationRequest $request,
        Plantation $plantation
    ) {
        if ($this->isAble('update', $plantation)) {
            $plantation->update($request->mappedAttributes());

            return new PlantationResource($plantation);
        }

        return $this->notAuthorized(
            'You are not authorized to update that plantation.'
        );
    }

    /**
     * Delete a plantation.
     *
     * Requires permission to delete the specified plantation.
     * Deletion is rejected when related records prevent removal.
     */
    public function destroy(Plantation $plantation)
    {
        if (! $this->isAble('delete', $plantation)) {
            return $this->notAuthorized(
                'You are not authorized to delete that plantation.'
            );
        }

        try {
            $plantation->delete();
        } catch (QueryException $exception) {
            if ((int) ($exception->errorInfo[1] ?? 0) === 1451) {
                return $this->error(
                    'This plantation has related records and cannot be deleted.',
                    409
                );
            }

            throw $exception;
        }

        return $this->ok('Plantation successfully deleted');
    }

    /**
     * Replace a plantation.
     *
     * PUT requires every editable field, including nullable fields.
     */
    public function replace(
        ReplacePlantationRequest $request,
        Plantation $plantation
    ) {
        if ($this->isAble('replace', $plantation)) {
            $plantation->update($request->mappedAttributes());

            return new PlantationResource($plantation);
        }

        return $this->notAuthorized(
            'You are not authorized to replace that plantation.'
        );
    }
}
