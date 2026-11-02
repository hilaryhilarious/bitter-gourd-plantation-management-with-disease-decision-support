<?php

namespace App\Policies\V1;

use App\Models\Classification;
use App\Models\Plantation;
use App\Models\User;

class ClassificationPolicy
{
    /**
     * Determine whether the user can view plantation classifications.
     */
    public function viewAny(
        User $user,
        Plantation $plantation
    ): bool {
        return $this->allows(
            $user,
            $plantation,
            'classification:view',
            'classification:view-own'
        );
    }

    /**
     * Determine whether the user can view the classification.
     */
    public function view(
        User $user,
        Classification $classification
    ): bool {
        $plantation = $classification->plantation;

        return $plantation instanceof Plantation
            && $this->viewAny($user, $plantation);
    }

    /**
     * Determine whether the user can create a classification.
     */
    public function store(
        User $user,
        Plantation $plantation
    ): bool {
        return $this->allows(
            $user,
            $plantation,
            'classification:create',
            'classification:create-own'
        );
    }

    /**
     * Check the account, token ability, and plantation assignment.
     */
    private function allows(
        User $user,
        Plantation $plantation,
        string $ownerAbility,
        string $caretakerAbility
    ): bool {
        if (
            $user->trashed()
            || $user->status !== 'active'
            || $plantation->trashed()
        ) {
            return false;
        }

        if ($user->isOwner()) {
            return $user->tokenCan($ownerAbility);
        }

        return $user->isCaretaker()
            && $user->tokenCan($caretakerAbility)
            && (string) $plantation->farmer_id
                === (string) $user->getKey();
    }

    /**
     * Determine whether the user can review the classification.
     */
    public function review(
        User $user,
        Classification $classification
    ): bool {
        return ! $user->trashed()
            && $user->status === 'active'
            && $user->isOwner()
            && $user->tokenCan('classification:review')
            && $this->view($user, $classification);
    }
}