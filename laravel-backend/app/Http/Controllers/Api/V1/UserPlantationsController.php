<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Filters\V1\PlantationFilter;
use App\Http\Resources\V1\PlantationResource;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;


class UserPlantationsController extends APIController
{
    public function index(
        Request $request,
        User $user,
        PlantationFilter $filters
    ): AnonymousResourceCollection {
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
}