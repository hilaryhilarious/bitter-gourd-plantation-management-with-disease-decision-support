<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\HarvestRequest;
use App\Http\Resources\V1\HarvestResource;
use App\Models\Harvest;
use App\Models\Plantation;
use Illuminate\Http\Request;

/**
 * @group Harvest Records
 *
 * Record and manage harvested bitter gourd quantities.
 */
class HarvestController extends APIController
{
    /**
     * Display a listing of the resource.
     *
     * @queryParam from string First harvest date to include. Example: 2026-11-01
     * @queryParam to string Last harvest date to include. Example: 2026-11-30
     * @queryParam page integer Page number. Example: 1
     */
    public function index(Request $request, Plantation $plantation)
    {
        abort_unless(
            $this->isAble('viewAny', [Harvest::class, $plantation]),
            403
        );

        $rules = [
            'batchId' => ['sometimes', 'required','integer',],
            'from' => ['sometimes', 'required', 'date_format:Y-m-d'],
            'to' => ['sometimes', 'required', 'date_format:Y-m-d'],
        ];

        if ($request->has('from') && $request->has('to')) {
            $rules['to'][] = 'after_or_equal:from';
        }

        $data = $request->validate($rules);

        $query = $plantation->harvests();

        if (isset($data['from'])) {
            $query->where('harvest_date', '>=', $data['from']);
        }

        if (isset($data['to'])) {
            $query->where('harvest_date', '<=', $data['to']);
        }

        if (isset($data['batchId'])) {
            $query->where('batch_id', $data['batchId']);
        }

        return HarvestResource::collection(
            $query
                ->orderByDesc('harvest_date')
                ->orderByDesc('harvest_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(
        HarvestRequest $request,
        Plantation $plantation
    ) {
        return new HarvestResource(
            $plantation->harvests()->create(
                $request->mappedAttributes()
            )
        );
    }

    /**
     * Display the specified resource.
     */
    public function show(
        Plantation $plantation,
        Harvest $harvest
    ) {
        abort_unless($this->isAble('view', $harvest), 403);

        return new HarvestResource($harvest);
    }

    /**
     * Update or replace the specified resource in storage.
     */
    public function update(
        HarvestRequest $request,
        Plantation $plantation,
        Harvest $harvest
    ) {
        $harvest->update($request->mappedAttributes());

        return new HarvestResource($harvest);
    }

    /**
     * Remove the specified resource from storage.
     *
     * Soft deletes the harvest record.
     */
    public function destroy(
        Plantation $plantation,
        Harvest $harvest
    ) {
        abort_unless($this->isAble('delete', $harvest), 403);

        $harvest->delete();

        return $this->ok('Harvest successfully deleted');
    }

    /**
     * List deleted harvest records.
     *
     * Owners only.
     */
    public function trash(Plantation $plantation)
    {
        $user = request()->user('api');

        abort_unless(
            $user->isOwner()
            && $user->tokenCan('harvest:restore'),
            403
        );

        return HarvestResource::collection(
            $plantation->harvests()
                ->onlyTrashed()
                ->orderByDesc('deleted_at')
                ->orderByDesc('harvest_id')
                ->paginate(15)
        );
    }

    /**
     * Restore a deleted harvest record.
     *
     * Owners only.
     */
    public function restore(Plantation $plantation, string $id)
    {
        $harvest = $plantation->harvests()
            ->onlyTrashed()
            ->findOrFail($id);

        abort_unless($this->isAble('restore', $harvest), 403);

        $harvest->restore();

        return new HarvestResource($harvest);
    }
}