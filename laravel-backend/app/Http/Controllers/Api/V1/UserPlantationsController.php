<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Filters\V1\PlantationFilter;
use App\Http\Requests\Api\V1\ReplacePlantationRequest;
use App\Http\Requests\Api\V1\StorePlantationRequest;
use App\Http\Requests\Api\V1\UpdatePlantationRequest;
use App\Http\Resources\V1\PlantationResource;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Http\Request;

/**
 * @group User Plantations
 *
 * Manage plantations belonging to the caretaker specified in the URL.
 */
class UserPlantationsController extends APIController
{
    /**
     * List a caretaker's plantations.
     *
     * Supports the same filters and sorting as the main plantation list.
     *
     * @queryParam status string Filter by status. Example: active
     * @queryParam plantationName string Filter by name. Example: *DEMO*
     * @queryParam createdAt string A date or inclusive date range. Example: 2026-11-01,2026-11-30
     * @queryParam updatedAt string A date or inclusive date range. Example: 2026-11-01,2026-11-30
     * @queryParam sort string Sort fields; prefix with - for descending. Example: -createdAt
     * @queryParam include string Include caretaker details. Example: caretaker
     * @queryParam page integer The page number. Example: 1
     */
    public function index(
        Request $request,
        User $user,
        PlantationFilter $filters
    ) {
        /** @var User|null $authenticatedUser */
        $authenticatedUser = $request->user('api');

        abort_unless($authenticatedUser instanceof User, 401);

        $canView = $authenticatedUser->isOwner()
            || (string) $authenticatedUser->getKey()
                === (string) $user->getKey();

        abort_unless($canView, 404);
        abort_unless($user->isCaretaker(), 404);

        return PlantationResource::collection(
            Plantation::query()
                ->where('farmer_id', $user->getKey())
                ->filter($filters)
                ->orderByDesc('plantation_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Create a plantation for a caretaker.
     *
     * The caretaker ID comes from the URL.
     * The body must still provide the crop variety relationship.
     */
    public function store(
        StorePlantationRequest $request,
        User $user
    ) {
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
     * Replace the specified resource in storage.
     */
    public function replace(
        ReplacePlantationRequest $request,
        User $user,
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

    /**
     * Update the specified resource in storage.
     */
    public function update(
        UpdatePlantationRequest $request,
        User $user,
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
     * Remove the specified resource from storage.
     */
    public function destroy(User $user, Plantation $plantation)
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
}