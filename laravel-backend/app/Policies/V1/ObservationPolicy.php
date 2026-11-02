<?php

namespace App\Policies\V1;

use App\Models\Observation;
use App\Models\Plantation;
use App\Models\User;

class ObservationPolicy
{
    /**
     * Determine whether the user can view plantation observations.
     */
    public function viewAny(User $user, Plantation $plantation): bool
    {
        return $this->allows($user, $plantation, 'view');
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Observation $observation): bool
    {
        return $this->allows(
            $user,
            $observation->plantation,
            'view'
        );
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
    public function update(User $user, Observation $observation): bool
    {
        return $this->allows(
            $user,
            $observation->plantation,
            'update'
        );
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, Observation $observation): bool
    {
        return $this->allows(
            $user,
            $observation->plantation,
            'replace'
        );
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Observation $observation): bool
    {
        return $this->allows(
            $user,
            $observation->plantation,
            'delete'
        );
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Observation $observation): bool
    {
        return $user->isOwner()
            && $user->tokenCan('observation:restore')
            && $observation->plantation !== null
            && ! $observation->plantation->trashed();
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
            && $user->tokenCan('observation:'.$action)
        ) {
            return true;
        }

        return $user->isCaretaker()
            && $user->tokenCan('observation:own:'.$action)
            && (string) $plantation->farmer_id
                === (string) $user->getKey();
    }
}