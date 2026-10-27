<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\V1\UserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CaretakerController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $query = User::query()
            ->whereHas('role', function ($query) {
                $query->where('role_name', 'caretaker');
            })
            ->has('plantations');

        if (! $user->isOwner()) {
            $query->whereKey($user->getKey());
        }

        return UserResource::collection(
            $query->orderBy('id')->paginate(15)->withQueryString()
        );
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
    public function show(Request $request, User $caretaker): UserResource 
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        $canView = $user->isOwner()
            || (string) $user->getKey() === (string) $caretaker->getKey();

        abort_unless($canView, 404);

        abort_unless(
            $caretaker->isCaretaker()
                && $caretaker->plantations()->exists(),
            404
        );

        return new UserResource($caretaker);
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
