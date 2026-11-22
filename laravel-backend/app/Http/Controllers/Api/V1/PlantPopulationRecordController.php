<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Plantation;
use App\Models\PlantingBatch;
use App\Models\PlantPopulationRecord;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PlantPopulationRecordController extends APIController
{
    private function checkView(Request $request, Plantation $plantation): void
    {
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        abort_unless(
            ! $plantation->trashed()
            && $user->status === 'active'
            && (
                $user->isOwner()
                || (
                    $user->isCaretaker()
                    && (string) $plantation->farmer_id === (string) $user->getKey()
                )
            ),
            404
        );
    }

    private function findBatch(Plantation $plantation, string $batch): PlantingBatch
    {
        return $plantation->plantingBatches()->findOrFail($batch);
    }

    public function index(
        Request $request,
        Plantation $plantation,
        string $batch
    ) {
        $this->checkView($request, $plantation);

        $plantingBatch = $this->findBatch($plantation, $batch);

        return response()->json(
            $plantingBatch->populationRecords()
                ->orderByDesc('recorded_at')
                ->orderByDesc('population_record_id')
                ->paginate(15)
        );
    }

    public function store(
        Request $request,
        Plantation $plantation,
        string $batch
    ) {
        $this->checkView($request, $plantation);
        $this->authorize('update', $plantation);

        $plantingBatch = $this->findBatch($plantation, $batch);

        $data = $request->validate([
            'recorded_at' => ['required', 'date_format:Y-m-d'],
            'germinated_count' => ['nullable', 'integer', 'min:0'],
            'living_count' => ['required', 'integer', 'min:0'],
            'casualty_count' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string'],
        ]);

        if (
            $plantingBatch->planted_at
            && $data['recorded_at'] < $plantingBatch->planted_at->format('Y-m-d')
        ) {
            throw ValidationException::withMessages([
                'recorded_at' => 'Population date cannot precede transplant date.',
            ]);
        }

        if (
            $plantingBatch->planting_positions !== null
            && $data['living_count'] > $plantingBatch->planting_positions
        ) {
            throw ValidationException::withMessages([
                'living_count' => 'Living plants cannot exceed planting positions.',
            ]);
        }

        if ($plantingBatch->populationRecords()
            ->whereDate('recorded_at', $data['recorded_at'])
            ->exists()) {
            throw ValidationException::withMessages([
                'recorded_at' => 'A population record already exists for this date.',
            ]);
        }

        $record = $plantingBatch->populationRecords()->create($data);

        return response()->json(['data' => $record], 201);
    }

    public function show(
        Request $request,
        Plantation $plantation,
        string $batch,
        string $populationRecord
    ) {
        $this->checkView($request, $plantation);

        $plantingBatch = $this->findBatch($plantation, $batch);

        $record = $plantingBatch->populationRecords()
            ->findOrFail($populationRecord);

        return response()->json(['data' => $record]);
    }
}
