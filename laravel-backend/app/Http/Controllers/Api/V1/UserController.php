<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Filters\V1\CaretakerFilter;
use App\Http\Requests\Api\V1\ReplaceUserRequest;
use App\Http\Requests\Api\V1\StoreUserRequest;
use App\Http\Requests\Api\V1\UpdateUserRequest;
use App\Http\Resources\V1\UserResource;
use App\Models\Role;
use App\Models\User;
use Illuminate\Support\Facades\DB;

class UserController extends APIController
{
    /**
     * Display a listing of the resource.
     */
    public function index(CaretakerFilter $filters)
    {
        if (! $this->isAble('viewAny', User::class)) {
            return $this->notAuthorized(
                'You are not authorized to list accounts.'
            );
        }

        return UserResource::collection(
            User::query()
                ->filter($filters)
                ->orderBy('id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreUserRequest $request)
    {
        $user = new User();

        foreach ($request->mappedAttributes() as $column => $value) {
            $user->setAttribute($column, $value);
        }

        $user->role_id = Role::query()
            ->where('role_name', Role::CARETAKER)
            ->sole()
            ->getKey();

        $user->save();

        return new UserResource($user);
    }

    /**
     * Display the specified resource.
     */
    public function show(User $user)
    {
        if (! $this->isAble('view', $user)) {
            return $this->notAuthorized(
                'You are not authorized to view that account.'
            );
        }

        if ($this->include('plantations')) {
            $user->load('plantations');
        }

        return new UserResource($user);
    }

    /**
     * Replace the specified resource in storage.
     */
    public function replace(ReplaceUserRequest $request, User $user)
    {
        return $this->saveUser(
            $request->mappedAttributes(),
            $user
        );
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateUserRequest $request, User $user)
    {
        return $this->saveUser(
            $request->mappedAttributes(),
            $user
        );
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        if (! $this->isAble('delete', $user)) {
            return $this->notAuthorized(
                'You are not authorized to delete that account.'
            );
        }

        DB::transaction(function () use ($user): void {
            $user->status = 'inactive';
            $user->save();
            $user->delete();
        });

        return $this->ok('User successfully deleted');
    }

    /**
     * Save validated account changes.
     */
    private function saveUser(
        array $attributes,
        User $user
    ): UserResource {
        if (
            array_key_exists('email', $attributes)
            && $attributes['email'] !== $user->email
        ) {
            $user->email_verified_at = null;
        }

        foreach ($attributes as $column => $value) {
            $user->setAttribute($column, $value);
        }

        $user->save();

        return new UserResource($user);
    }
}