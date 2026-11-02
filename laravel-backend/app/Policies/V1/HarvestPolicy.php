<?php

namespace App\Policies\V1;

use App\Models\Harvest;
use App\Models\Plantation;
use App\Models\User;

class HarvestPolicy
{
    /**
     * Determine whether the user can view plantation harvests.
     */
    public function viewAny(User $user, Plantation $plantation): bool
    {
        return $this->allows($user, $plantation, 'view');
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Harvest $harvest): bool
    {
        return $this->allows($user, $harvest->plantation, 'view');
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
    public function update(User $user, Harvest $harvest): bool
    {
        return $this->allows($user, $harvest->plantation, 'update');
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, Harvest $harvest): bool
    {
        return $this->allows($user, $harvest->plantation, 'replace');
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Harvest $harvest): bool
    {
        return $this->allows($user, $harvest->plantation, 'delete');
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Harvest $harvest): bool
    {
        return $user->isOwner()
            && $user->tokenCan('harvest:restore')
            && $harvest->plantation !== null
            && ! $harvest->plantation->trashed();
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
            && $user->tokenCan('harvest:'.$action)
        ) {
            return true;
        }

        return $user->isCaretaker()
            && $user->tokenCan('harvest:own:'.$action)
            && (string) $plantation->farmer_id
                === (string) $user->getKey();
    }
}