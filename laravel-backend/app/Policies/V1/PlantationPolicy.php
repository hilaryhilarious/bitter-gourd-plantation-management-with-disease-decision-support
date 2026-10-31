<?php

namespace App\Policies\V1;

use App\Models\Plantation;
use App\Models\User;

class PlantationPolicy
{
    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Plantation $plantation): bool
    {
        if ($user->status !== 'active') {
            return false;
        }

        return $user->isOwner()
            || (
                $user->isCaretaker()
                && (string) $plantation->farmer_id
                    === (string) $user->getKey()
            );
    }
}