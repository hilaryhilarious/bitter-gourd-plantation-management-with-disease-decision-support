<?php

namespace App\Permissions\V1;

use App\Models\User;

final class Abilities
{
    public const CreatePlantation = 'plantation:create';
    public const CreateOwnPlantation = 'plantation:own:create';

    public const UpdatePlantation = 'plantation:update';
    public const UpdateOwnPlantation = 'plantation:own:update';

    public const ReplacePlantation = 'plantation:replace';
    public const ReplaceOwnPlantation = 'plantation:own:replace';

    public const DeletePlantation = 'plantation:delete';
    public const DeleteOwnPlantation = 'plantation:own:delete';

    public const ViewUsers = 'user:view';
    public const CreateUser = 'user:create';
    public const UpdateUser = 'user:update';
    public const ReplaceUser = 'user:replace';
    public const DeleteUser = 'user:delete';

    /**
     * Get the abilities assigned to the user's role.
     *
     * @return array<int, string>
     */
    public static function getAbilities(User $user): array
    {
        if ($user->trashed() || $user->status !== 'active') {
            return [];
        }

        if ($user->isOwner()) {
            return [
                self::CreatePlantation,
                self::UpdatePlantation,
                self::ReplacePlantation,
                self::DeletePlantation,
                self::ViewUsers,
                self::CreateUser,
                self::UpdateUser,
                self::ReplaceUser,
                self::DeleteUser,
            ];
        }

        if ($user->isCaretaker()) {
            return [
                self::CreateOwnPlantation,
                self::UpdateOwnPlantation,
                self::ReplaceOwnPlantation,
                self::DeleteOwnPlantation,
            ];
        }

        return [];
    }
}