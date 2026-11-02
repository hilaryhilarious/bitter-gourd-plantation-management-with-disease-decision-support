<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\V1\ReviewClassificationRequest;
use App\Http\Requests\Api\V1\StoreClassificationRequest;
use App\Http\Resources\Api\V1\ClassificationResource;
use App\Models\Classification;
use App\Models\Plantation;
use App\Services\ClassificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;

/**
 * @group Leaf Classifications
 *
 * @authenticated
 */
class ClassificationController extends Controller
{
    /**
     * List classification history for a plantation.
     *
     * @queryParam page integer The results page. Example: 1
     */
    public function index(Request $request, Plantation $plantation)
    {
        Gate::forUser($request->user('api'))->authorize(
            'viewAny',
            [Classification::class, $plantation]
        );

        return ClassificationResource::collection(
            $plantation->classifications()
                ->with([
                    'modelClass.modelVersion',
                    'modelClass.diseaseClass',
                ])
                ->orderByDesc('classified_at')
                ->orderByDesc('classification_id')
                ->paginate(15)
                ->withQueryString()
        );
    }

    /**
     * Upload and classify a bitter-gourd leaf.
     *
     * @bodyParam image file required A JPEG, PNG, or WebP up to 5 MB.
     */
    public function store(
        StoreClassificationRequest $request,
        Plantation $plantation,
        ClassificationService $service
    ) {
        $classification = $service->classify(
            $request->user('api'),
            $plantation,
            $request->file('image')
        );

        return (new ClassificationResource($classification))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * Display a saved classification.
     */
    public function show(
        Request $request,
        Plantation $plantation,
        Classification $classification
    ) {
        $this->authorizeRecord($request, $plantation, $classification);

        return new ClassificationResource(
            $classification->load([
                'modelClass.modelVersion',
                'modelClass.diseaseClass',
            ])
        );
    }

    /**
     * Display the private image for a saved classification.
     */
    public function image(
        Request $request,
        Plantation $plantation,
        Classification $classification
    ) {
        $this->authorizeRecord($request, $plantation, $classification);

        $path = (string) $classification->image_storage_path;

        // Only server-generated classification image paths are accepted.
        abort_unless(
            preg_match(
                '/\Aclassifications\/[a-f0-9-]{36}\.(jpg|png|webp)\z/',
                $path
            ) === 1,
            404
        );

        $disk = Storage::disk('leaf_images');

        abort_unless($disk->exists($path), 404);

        return response()->file($disk->path($path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Record an owner review of a classification.
     */
    public function review(
        ReviewClassificationRequest $request,
        Plantation $plantation,
        Classification $classification,
        ClassificationService $service
    ) {
        abort_unless(
            (string) $classification->plantation_id
                === (string) $plantation->getKey(),
            404
        );

        return new ClassificationResource(
            $service->review(
                $request->user('api'),
                $classification,
                $request->validated('data.attributes.reviewNotes')
            )
        );
    }

    /**
     * Check plantation membership and record visibility.
     */
    private function authorizeRecord(
        Request $request,
        Plantation $plantation,
        Classification $classification
    ): void {
        abort_unless(
            (string) $classification->plantation_id
                === (string) $plantation->getKey(),
            404
        );

        Gate::forUser($request->user('api'))->authorize(
            'view',
            $classification
        );
    }
}