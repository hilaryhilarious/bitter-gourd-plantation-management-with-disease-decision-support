<?php

namespace App\Services;

use App\Models\Plantation;

class HarvestProductivityReportService
{
    public function forPlantation(Plantation $plantation): array
    {
        $harvests = $plantation->harvests();

        $totalCount = (clone $harvests)->count();
        $totalQuantity = (clone $harvests)->sum('quantity_kg');
        $averageQuantity = (clone $harvests)->avg('quantity_kg');

        $firstHarvestDate = (clone $harvests)->min('harvest_date');
        $latestHarvestDate = (clone $harvests)->max('harvest_date');

        $batchTotals = (clone $harvests)
            ->whereNotNull('batch_id')
            ->selectRaw('
                batch_id,
                COUNT(*) AS harvest_count,
                SUM(quantity_kg) AS total_quantity_kg,
                AVG(quantity_kg) AS average_quantity_kg,
                MIN(harvest_date) AS first_harvest_date,
                MAX(harvest_date) AS latest_harvest_date
            ')
            ->groupBy('batch_id')
            ->orderBy('batch_id')
            ->get();

        $batchIds = $batchTotals->pluck('batch_id');

        $batches = $plantation->plantingBatches()
            ->whereIn('batch_id', $batchIds)
            ->get()
            ->keyBy('batch_id');

        $batchReports = $batchTotals
            ->map(function ($row) use ($batches): array {
                $batch = $batches->get($row->batch_id);

                return [
                    'batchId' => (int) $row->batch_id,
                    'plotLabel' => $batch?->plot_label ?? 'Unavailable batch',
                    'harvestCount' => (int) $row->harvest_count,
                    'totalQuantityKg' => $this->formatKg($row->total_quantity_kg),
                    'averageQuantityKg' => $this->formatKg($row->average_quantity_kg),
                    'firstHarvestDate' => $row->first_harvest_date,
                    'latestHarvestDate' => $row->latest_harvest_date,
                ];
            })
            ->values()
            ->all();

        $unassigned = (clone $harvests)->whereNull('batch_id');

        return [
            'plantationId' => $plantation->getKey(),
            'plantationName' => $plantation->plantation_name,
            'summary' => [
                'harvestCount' => (int) $totalCount,
                'totalQuantityKg' => $this->formatKg($totalQuantity),
                'averageQuantityKg' => $this->formatKg($averageQuantity),
                'firstHarvestDate' => $firstHarvestDate,
                'latestHarvestDate' => $latestHarvestDate,
            ],
            'batches' => $batchReports,
            'unassignedHarvests' => [
                'harvestCount' => (clone $unassigned)->count(),
                'totalQuantityKg' => $this->formatKg(
                    (clone $unassigned)->sum('quantity_kg')
                ),
                'averageQuantityKg' => $this->formatKg(
                    (clone $unassigned)->avg('quantity_kg')
                ),
                'firstHarvestDate' => (clone $unassigned)->min('harvest_date'),
                'latestHarvestDate' => (clone $unassigned)->max('harvest_date'),
            ],
        ];
    }

    private function formatKg(mixed $quantity): string
    {
        return number_format((float) ($quantity ?? 0), 3, '.', '');
    }
}