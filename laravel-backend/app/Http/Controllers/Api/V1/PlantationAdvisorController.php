<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V1\GuidanceResource;
use App\Models\Plantation;
use App\Services\PlantationAdvisorService;

/**
 * @group Plantation Maintenance Advisor
 *
 * Retrieve reviewed guidance matching plantation records.
 */
class PlantationAdvisorController extends APIController
{
    /**
     * Display relevant plantation guidance.
     *
     * @queryParam page integer Page number. Example: 1
     */
    public function show(
        Plantation $plantation,
        PlantationAdvisorService $service
    ) {
        abort_unless(
            $this->isAble('advisor', $plantation),
            403
        );

        $result = $service->forPlantation($plantation);

        return GuidanceResource::collection(
            $result['guidance']
        )->additional([
            'context' => $result['context'],
        ]);
    }
}