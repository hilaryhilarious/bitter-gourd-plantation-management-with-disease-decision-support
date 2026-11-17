<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Plantation;
use App\Models\PlantingBatch;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PlantReplacementRecordController extends APIController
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
            $plantingBatch->replacementRecords()
                ->orderByDesc('replaced_at')
                ->orderByDesc('replacement_id')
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
            'replaced_at' => ['required', 'date_format:Y-m-d'],
            'quantity' => ['required', 'integer', 'min:1'],
            'reason' => ['nullable', 'string', 'max:150'],
            'notes' => ['nullable', 'string'],
        ]);

        if (
            $plantingBatch->planted_at
            && $data['replaced_at'] < $plantingBatch->planted_at->format('Y-m-d')
        ) {
            throw ValidationException::withMessages([
                'replaced_at' => 'Replacement date cannot precede transplant date.',
            ]);
        }

        $record = $plantingBatch->replacementRecords()->create($data);

        return response()->json(['data' => $record], 201);
    }

    public function show(
        Request $request,
        Plantation $plantation,
        string $batch,
        string $replacementRecord
    ) {
        $this->checkView($request, $plantation);

        $plantingBatch = $this->findBatch($plantation, $batch);

        $record = $plantingBatch->replacementRecords()
            ->findOrFail($replacementRecord);

        return response()->json(['data' => $record]);
    }
}

