<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Resources\V1\HarvestProductivityReportResource;
use App\Models\Harvest;
use App\Models\Plantation;
use App\Services\HarvestProductivityReportService;
use Illuminate\Http\JsonResponse;

class HarvestProductivityReportController extends APIController
{
    public function __invoke(
        Plantation $plantation,
        HarvestProductivityReportService $reportService
    ): HarvestProductivityReportResource|JsonResponse {
        abort_unless(
            $this->isAble('viewAny', [Harvest::class, $plantation]),
            403
        );

        $report = $reportService->forPlantation($plantation);

        return new HarvestProductivityReportResource($report);
    }
}