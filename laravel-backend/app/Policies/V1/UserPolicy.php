<?php

namespace App\Policies\V1;

use App\Models\User;
use App\Permissions\V1\Abilities;

class UserPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return $this->allowed($user, Abilities::ViewUsers);
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, User $model): bool
    {
        return $this->allowed($user, Abilities::ViewUsers);
    }

    /**
     * Determine whether the user can create models.
     */
    public function store(User $user): bool
    {
        return $this->allowed($user, Abilities::CreateUser);
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, User $model): bool
    {
        return $model->isCaretaker()
            && $this->allowed($user, Abilities::UpdateUser);
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, User $model): bool
    {
        return $model->isCaretaker()
            && $this->allowed($user, Abilities::ReplaceUser);
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, User $model): bool
    {
        return $model->isCaretaker()
            && $this->allowed($user, Abilities::DeleteUser);
    }

    /**
     * Check the current account and token permission.
     */
    private function allowed(User $user, string $ability): bool
    {
        return ! $user->trashed()
            && $user->status === 'active'
            && $user->isOwner()
            && $user->tokenCan($ability);
    }
}