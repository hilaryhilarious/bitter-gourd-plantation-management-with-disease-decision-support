<?php

namespace App\Policies\V1;

use App\Models\Activity;
use App\Models\Plantation;
use App\Models\User;

class ActivityPolicy
{
    /**
     * Determine whether the user can view plantation activities.
     */
    public function viewAny(User $user, Plantation $plantation): bool
    {
        return $this->allows($user, $plantation, 'view');
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Activity $activity): bool
    {
        return $this->allows($user, $activity->plantation, 'view');
    }

    /**
     * Determine whether the user can create models.
     */
    public function store(User $user, Plantation $plantation): bool
    {
        return $this->allows($user, $plantation, 'create');
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Activity $activity): bool
    {
        return $this->allows($user, $activity->plantation, 'update');
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, Activity $activity): bool
    {
        return $this->allows($user, $activity->plantation, 'replace');
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Activity $activity): bool
    {
        return $this->allows($user, $activity->plantation, 'delete');
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Activity $activity): bool
    {
        return $user->isOwner()
            && $user->tokenCan('activity:restore')
            && $activity->plantation !== null
            && ! $activity->plantation->trashed();
    }

    /**
     * Check permissions against a non-deleted plantation.
     */
    private function allows(
        User $user,
        ?Plantation $plantation,
        string $action
    ): bool {
        if (
            ! $plantation
            || $plantation->trashed()
            || $user->status !== 'active'
        ) {
            return false;
        }

        if (
            $user->isOwner()
            && $user->tokenCan('activity:'.$action)
        ) {
            return true;
        }

        return $user->isCaretaker()
            && $user->tokenCan('activity:own:'.$action)
            && (string) $plantation->farmer_id
                === (string) $user->getKey();
    }
}