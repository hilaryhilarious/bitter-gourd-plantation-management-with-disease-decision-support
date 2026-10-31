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
class PlantationController extends APIController
{
    /**
     * Display a listing of the resource.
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
     * Display the specified resource.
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
     * Update the specified resource in storage.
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
     * Remove the specified resource from storage.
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
     * Replace the specified resource in storage.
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
