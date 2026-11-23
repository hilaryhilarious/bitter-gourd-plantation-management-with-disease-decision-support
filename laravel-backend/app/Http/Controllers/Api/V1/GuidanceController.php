<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Requests\Api\V1\GuidanceRequest;
use App\Http\Resources\V1\GuidanceResource;
use App\Models\Guidance;
use App\Services\GuidanceService;
use Illuminate\Http\Request;

/**
 * @group Guidance Management
 *
 * Maintain reviewed decision-support content.
 */
class GuidanceController extends APIController
{
    /**
     * Display a listing of the resource.
     *
     * @queryParam category string Guidance category. Example: maintenance
     * @queryParam page integer Page number. Example: 1
     */
    public function diseaseClasses(\Illuminate\Http\Request $request): \Illuminate\Http\JsonResponse
    {
        abort_unless($request->user('api')?->isOwner(), 403);

        $classes = \App\Models\DiseaseClass::query()
            ->orderBy('class_name')
            ->orderBy('class_id')
            ->get(['class_id', 'class_name'])
            ->map(fn ($class) => [
                'id' => (string) $class->getKey(),
                'attributes' => ['className' => $class->class_name],
            ]);

        return response()->json(['data' => $classes]);
    }

    public function index(Request $request)
    {
        abort_unless(
            $this->isAble('viewAny', Guidance::class),
            403
        );

        $data = $request->validate([
            'category' => [
                'sometimes',
                'required',
                'in:general,disease,pest,plant_health,maintenance,harvest',
            ],
        ]);

        $query = Guidance::query()
            ->with([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ]);

        if (! $request->user('api')->isOwner()) {
            $query->where('is_active', true)
                ->whereNotNull('reviewed_by')
                ->whereNotNull('reviewed_at');
        }

        if (isset($data['category'])) {
            $query->where('category', $data['category']);
        }

        return GuidanceResource::collection(
            $query
                ->orderBy('title')
                ->orderBy('guidance_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(
        GuidanceRequest $request,
        GuidanceService $service
    ) {
        return new GuidanceResource(
            $service->save(
                new Guidance(),
                $request->mappedAttributes(),
                $request->validated('data.relationships', [])
            )
        );
    }

    /**
     * Display the specified resource.
     */
    public function show(Guidance $guidance)
    {
        abort_unless($this->isAble('view', $guidance), 404);

        return new GuidanceResource(
            $guidance->load([
                'diseaseClasses',
                'observationTypes',
                'activityTypes',
            ])
        );
    }

    /**
     * Update or replace guidance and return it to draft.
     */
    public function update(
        GuidanceRequest $request,
        Guidance $guidance,
        GuidanceService $service
    ) {
        return new GuidanceResource(
            $service->save(
                $guidance,
                $request->mappedAttributes(),
                $request->validated('data.relationships', [])
            )
        );
    }

    /**
     * Record owner review and publish the guidance.
     */
    public function publish(
        Request $request,
        Guidance $guidance,
        GuidanceService $service
    ) {
        abort_unless($this->isAble('publish', $guidance), 403);

        return new GuidanceResource(
            $service->publish($guidance, $request->user('api'))
        );
    }

    /**
     * Remove the specified resource from storage.
     *
     * Soft deletes the entry and preserves its links.
     */
    public function destroy(Guidance $guidance)
    {
        abort_unless($this->isAble('delete', $guidance), 403);

        $guidance->delete();

        return $this->ok('Guidance successfully deleted');
    }

    /**
     * List deleted guidance.
     *
     * Owners only.
     */
    public function trash()
    {
        abort_unless(
            $this->isAble('viewTrash', Guidance::class),
            403
        );

        return GuidanceResource::collection(
            Guidance::onlyTrashed()
                ->with([
                    'diseaseClasses',
                    'observationTypes',
                    'activityTypes',
                ])
                ->orderByDesc('deleted_at')
                ->orderByDesc('guidance_id')
                ->paginate(15)
        );
    }

    /**
     * Restore deleted guidance as an unpublished draft.
     */
    public function restore(string $id, GuidanceService $service)
    {
        abort_unless(
            $this->isAble('viewTrash', Guidance::class),
            403
        );

        $guidance = Guidance::onlyTrashed()->findOrFail($id);

        abort_unless($this->isAble('restore', $guidance), 403);

        return new GuidanceResource(
            $service->restore($guidance)
        );
    }
}