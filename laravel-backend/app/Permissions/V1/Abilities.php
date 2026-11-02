<?php

namespace App\Permissions\V1;

use App\Models\User;

final class Abilities
{
    //Plantation Abilities
    public const CreatePlantation = 'plantation:create';
    public const CreateOwnPlantation = 'plantation:own:create';
    public const UpdatePlantation = 'plantation:update';
    public const UpdateOwnPlantation = 'plantation:own:update';
    public const ReplacePlantation = 'plantation:replace';
    public const ReplaceOwnPlantation = 'plantation:own:replace';
    public const DeletePlantation = 'plantation:delete';
    public const DeleteOwnPlantation = 'plantation:own:delete';

    //User Abilities
    public const ViewUsers = 'user:view';
    public const CreateUser = 'user:create';
    public const UpdateUser = 'user:update';
    public const ReplaceUser = 'user:replace';
    public const DeleteUser = 'user:delete';

    //Plantation History Abilities
    public const ViewPlantationHistory = 'plantation:history';
    public const RestorePlantation = 'plantation:restore';

    //Observation Abilities
    public const ViewObservation = 'observation:view';
    public const ViewOwnObservation = 'observation:own:view';
    public const CreateObservation = 'observation:create';
    public const CreateOwnObservation = 'observation:own:create';
    public const UpdateObservation = 'observation:update';
    public const UpdateOwnObservation = 'observation:own:update';
    public const ReplaceObservation = 'observation:replace';
    public const ReplaceOwnObservation = 'observation:own:replace';
    public const DeleteObservation = 'observation:delete';
    public const DeleteOwnObservation = 'observation:own:delete';
    public const RestoreObservation = 'observation:restore';

    //Activity Abilities
    public const ViewActivity = 'activity:view';
    public const ViewOwnActivity = 'activity:own:view';
    public const CreateActivity = 'activity:create';
    public const CreateOwnActivity = 'activity:own:create';
    public const UpdateActivity = 'activity:update';
    public const UpdateOwnActivity = 'activity:own:update';
    public const ReplaceActivity = 'activity:replace';
    public const ReplaceOwnActivity = 'activity:own:replace';
    public const DeleteActivity = 'activity:delete';
    public const DeleteOwnActivity = 'activity:own:delete';
    public const RestoreActivity = 'activity:restore';

    //Harvest Abilities
    public const ViewHarvest = 'harvest:view';
    public const ViewOwnHarvest = 'harvest:own:view';
    public const CreateHarvest = 'harvest:create';
    public const CreateOwnHarvest = 'harvest:own:create';
    public const UpdateHarvest = 'harvest:update';
    public const UpdateOwnHarvest = 'harvest:own:update';
    public const ReplaceHarvest = 'harvest:replace';
    public const ReplaceOwnHarvest = 'harvest:own:replace';
    public const DeleteHarvest = 'harvest:delete';
    public const DeleteOwnHarvest = 'harvest:own:delete';
    public const RestoreHarvest = 'harvest:restore';

    //Guidance Abilities
    public const ViewGuidance = 'guidance:view';
    public const CreateGuidance = 'guidance:create';
    public const UpdateGuidance = 'guidance:update';
    public const ReplaceGuidance = 'guidance:replace';
    public const DeleteGuidance = 'guidance:delete';
    public const PublishGuidance = 'guidance:publish';
    public const RestoreGuidance = 'guidance:restore';

    //Advisor Abilities
    public const ViewAdvisor = 'advisor:view';

    //Classification Abilities
    public const ViewClassification = 'classification:view';
    public const ViewOwnClassification = 'classification:view-own';
    public const CreateClassification = 'classification:create';
    public const CreateOwnClassification = 'classification:create-own';

    // Other Abilities
    public const ReviewClassification = 'classification:review';
    public const ViewDashboard = 'dashboard:view';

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
                self::ViewPlantationHistory,
                self::RestorePlantation,
                self::ViewObservation,
                self::CreateObservation,
                self::UpdateObservation,
                self::ReplaceObservation,
                self::DeleteObservation,
                self::RestoreObservation,
                self::ViewActivity,
                self::CreateActivity,
                self::UpdateActivity,
                self::ReplaceActivity,
                self::DeleteActivity,
                self::RestoreActivity,  
                self::ViewHarvest,
                self::CreateHarvest,
                self::UpdateHarvest,
                self::ReplaceHarvest,
                self::DeleteHarvest,
                self::RestoreHarvest,
                self::ViewGuidance,
                self::CreateGuidance,
                self::UpdateGuidance,
                self::ReplaceGuidance,
                self::DeleteGuidance,
                self::PublishGuidance,
                self::RestoreGuidance,
                self::ViewAdvisor,
                self::ViewClassification,
                self::CreateClassification,
                self::ReviewClassification,
                self::ViewDashboard,
            ];
        }

        if ($user->isCaretaker()) {
            return [
                self::CreateOwnPlantation,
                self::UpdateOwnPlantation,
                self::ReplaceOwnPlantation,
                self::DeleteOwnPlantation,
                self::ViewOwnObservation,
                self::CreateOwnObservation,
                self::UpdateOwnObservation,
                self::ReplaceOwnObservation,
                self::DeleteOwnObservation,
                self::ViewOwnActivity,
                self::CreateOwnActivity,
                self::UpdateOwnActivity,
                self::ReplaceOwnActivity,
                self::DeleteOwnActivity,
                self::ViewOwnHarvest,
                self::CreateOwnHarvest,
                self::UpdateOwnHarvest,
                self::ReplaceOwnHarvest,
                self::DeleteOwnHarvest,
                self::ViewGuidance,
                self::ViewAdvisor,
                self::ViewOwnClassification,
                self::CreateOwnClassification,
                self::ViewDashboard,
            ];
        }

        return [];
    }
}