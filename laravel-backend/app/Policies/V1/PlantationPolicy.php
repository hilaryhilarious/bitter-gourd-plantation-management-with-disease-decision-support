<?php

namespace App\Policies\V1;

use App\Models\Plantation;
use App\Models\User;
use App\Permissions\V1\Abilities;

class PlantationPolicy
{
    /**
     * Determine whether the user can create models.
     */
    public function store(User $user): bool
    {
        return $user->status === 'active'
            && (
                $user->tokenCan(Abilities::CreatePlantation)
                || $user->tokenCan(Abilities::CreateOwnPlantation)
            );
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, Plantation $plantation): bool
    {
        return $this->allows(
            $user,
            $plantation,
            Abilities::UpdatePlantation,
            Abilities::UpdateOwnPlantation
        );
    }

    /**
     * Determine whether the user can replace the model.
     */
    public function replace(User $user, Plantation $plantation): bool
    {
        return $this->allows(
            $user,
            $plantation,
            Abilities::ReplacePlantation,
            Abilities::ReplaceOwnPlantation
        );
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, Plantation $plantation): bool
    {
        return $this->allows(
            $user,
            $plantation,
            Abilities::DeletePlantation,
            Abilities::DeleteOwnPlantation
        );
    }

    /**
     * Check broad access or access limited to owned plantations.
     */
    private function allows(
        User $user,
        Plantation $plantation,
        string $broadAbility,
        string $ownAbility
    ): bool {
        if ($user->status !== 'active') {
            return false;
        }

        if ($user->isOwner() && $user->tokenCan($broadAbility)) {
            return true;
        }

        return $user->isCaretaker()
            && $user->tokenCan($ownAbility)
            && (string) $plantation->farmer_id
                === (string) $user->getKey();
    }

    /**
     * Determine whether the user can view plantation history.
     */
    public function viewHistory(User $user): bool
    {
        return $user->status === 'active'
            && $user->isOwner()
            && $user->tokenCan(Abilities::ViewPlantationHistory);
    }

    /**
     * Determine whether the user can restore the model.
     */
    public function restore(User $user, Plantation $plantation): bool
    {
        return $user->status === 'active'
            && $user->isOwner()
            && $user->tokenCan(Abilities::RestorePlantation);
    }

    /**
     * Determine whether the user can view plantation decision support.
     */
    public function advisor(User $user, Plantation $plantation): bool
    {
        if (
            $user->status !== 'active'
            || $plantation->trashed()
            || ! $user->tokenCan(Abilities::ViewAdvisor)
        ) {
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