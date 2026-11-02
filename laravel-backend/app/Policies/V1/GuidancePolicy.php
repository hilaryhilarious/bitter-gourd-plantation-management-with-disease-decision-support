<?php

namespace App\Policies\V1;

use App\Models\Guidance;
use App\Models\User;

class GuidancePolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return $user->tokenCan('guidance:view');
    }

    /**
     * Determine whether the user can view the model.
     */
    public function view(User $user, Guidance $guidance): bool
    {
        if (! $user->tokenCan('guidance:view')) {
            return false;
        }

        return $user->isOwner()
            || (
                $user->isCaretaker()
                && $guidance->is_active
                && $guidance->reviewed_by !== null
                && $guidance->reviewed_at !== null
            );
    }

    /**
     * Determine whether the user can create models.
     */
    public function store(User $user): bool
    {
        return $this->ownerCan($user, 'create');
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Guidance $guidance): bool
    {
        return $this->ownerCan($user, 'update');
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, Guidance $guidance): bool
    {
        return $this->ownerCan($user, 'replace');
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Guidance $guidance): bool
    {
        return $this->ownerCan($user, 'delete');
    }

    /**
     * Determine whether the user can publish the model.
     */
    public function publish(User $user, Guidance $guidance): bool
    {
        return $this->ownerCan($user, 'publish');
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Guidance $guidance): bool
    {
        return $this->ownerCan($user, 'restore');
    }

    /**
     * Determine whether the user can view deleted guidance.
     */
    public function viewTrash(User $user): bool
    {
        return $this->ownerCan($user, 'restore');
    }

    /**
     * Check an owner-only permission.
     */
    private function ownerCan(User $user, string $action): bool
    {
        return $user->isOwner()
            && $user->tokenCan('guidance:'.$action);
    }
}