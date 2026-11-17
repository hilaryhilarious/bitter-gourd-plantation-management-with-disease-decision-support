<?php

namespace App\Http\Controllers\Api\V1;

use App\Models\Plantation;
use App\Models\PlantingBatch;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class PlantingBatchController extends APIController
{
    private function checkView(Request $request, Plantation $plantation): void
    {
        /** @var User|null $user */
        $user = $request->user('api');

        abort_unless($user instanceof User, 401);

        abort_unless(
            ! $plantation->trashed()
            && $user->status === 'active'
            && (
                $user->isOwner()
                || (
                    $user->isCaretaker()
                    && (string) $plantation->farmer_id
                        === (string) $user->getKey()
                )
            ),
            404
        );
    }

    private function checkWrite(Plantation $plantation): void
    {
        $this->authorize('update', $plantation);
    }

    private function findBatch(
        Plantation $plantation,
        string $batch
    ): PlantingBatch {
        return $plantation->plantingBatches()
            ->findOrFail($batch);
    }


    private function validatedData(Request $request,bool $update = false): array
    {
        $required = $update ? 'sometimes' : 'required';

        return $request->validate([
            'plot_label' => [$required, 'string', 'max:100'],
            'sown_at' => ['sometimes', 'nullable', 'date'],
            'planted_at' => ['sometimes', 'nullable', 'date'],
            'seeds_planted' => ['sometimes', 'integer', 'min:0'],
            'initial_transplanted_count' => [
                'sometimes', 'integer', 'min:0',
            ],
            'planting_positions' => [
                'sometimes', 'nullable', 'integer', 'min:0',
            ],
            'hill_spacing_m' => [
                'sometimes', 'nullable', 'numeric', 'gt:0', 'max:999.99',
            ],
            'row_spacing_m' => [
                'sometimes', 'nullable', 'numeric', 'gt:0', 'max:999.99',
            ],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);
    }

    private function validateBatchRules(array $data): void
    {
        $errors = [];

        if (
            ! empty($data['sown_at'])
            && ! empty($data['planted_at'])
            && $data['planted_at'] < $data['sown_at']
        ) {
            $errors['planted_at'] =
                'Transplant date cannot be earlier than sowing date.';
        }
        if (
            ($data['planting_positions'] ?? null) !== null
            && ($data['initial_transplanted_count'] ?? 0)
                > $data['planting_positions']
        ) {
            $errors['initial_transplanted_count'] =
                'Initial transplanted count cannot exceed planting positions.';
        }

        if ($errors !== []) {
            throw ValidationException::withMessages($errors);
        }
    }

    public function index(Request $request, Plantation $plantation)
    {
        $this->checkView($request, $plantation);

        return response()->json(
            $plantation->plantingBatches()
                ->orderByDesc('batch_id')
                ->paginate(15)
        );
    }

    public function store(Request $request, Plantation $plantation)
    {
        $this->checkView($request, $plantation);
        $this->checkWrite($plantation);

        $data = $this->validatedData($request);
        $this->validateBatchRules(array_merge([
            'initial_transplanted_count' => 0,
            'planting_positions' => null,
        ], $data));

        $batch = $plantation->plantingBatches()->create($data);

        return response()->json(['data' => $batch], 201);
    }

    public function show(
        Request $request,
        Plantation $plantation,
        string $batch
    ) {
        $this->checkView($request, $plantation);

        $record = $this->findBatch($plantation, $batch);

        return response()->json([
            'data' => $record->loadCount([
                'populationRecords',
                'replacementRecords',
            ]),
        ]);
    }

    public function update(
        Request $request,
        Plantation $plantation,
        string $batch
    ) {
        $this->checkView($request, $plantation);
        $this->checkWrite($plantation);

        $record = $this->findBatch($plantation, $batch);

        $data = $this->validatedData($request, true);
        $merged = array_merge($record->getAttributes(), $data);

        $this->validateBatchRules($merged);

        $record->update($data);

        return response()->json(['data' => $record->refresh()]);
    }

    public function destroy(
        Request $request,
        Plantation $plantation,
        string $batch
    ) {
        $this->checkView($request, $plantation);
        $this->checkWrite($plantation);

        $record = $this->findBatch($plantation, $batch);

        $record->delete();

        return response()->json([
            'message' => 'Planting batch archived successfully.',
        ]);
    }
}
