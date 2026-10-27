<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V1\PlantationResource;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PlantationController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request) : AnonymousResourceCollection 
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $query = Plantation::query();

        if (!$user->isOwner()) {
            $query->where('farmer_id', $user->id);
        }

        $plantations = $query
            ->orderByDesc('plantation_id')
            ->paginate(15)
            ->withQueryString();

        return PlantationResource::collection($plantations);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show( Request $request, Plantation $plantation): PlantationResource 
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $canView = $user->isOwner()
            || (string) $plantation->farmer_id === (string) $user->id;

        // Do not expose another caretaker's record.
        abort_unless($canView, 404);

        return new PlantationResource($plantation);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
