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
use App\Http\Resources\V1\GuidanceResource;
use App\Permissions\V1\Abilities;
use App\Services\ClassificationGuidanceService;
use Throwable;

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
     * Upload a leaf image and return its prediction and guidance.
     */
    public function store(StoreClassificationRequest $request, Plantation $plantation, ClassificationService $service, ClassificationGuidanceService $guidanceService)
    {
        $classification = $service->classify(
            $request->user('api'),
            $plantation,
            $request->file('image'),
            $this->language($request)
        );

        return (new ClassificationResource($classification))
            ->additional([
                'guidance' => $this->guidancePayload(
                    $request,
                    $classification,
                    $guidanceService
                ),
            ])
            ->response()
            ->setStatusCode(201);
    }

        /**
     * Display a saved prediction with its matching published guidance.
     */
    public function show(
        Request $request,
        Plantation $plantation,
        Classification $classification,
        ClassificationGuidanceService $guidanceService
    ) {
        $this->authorizeRecord(
            $request,
            $plantation,
            $classification
        );

        $classification->load([
            'modelClass.modelVersion',
            'modelClass.diseaseClass',
        ]);

        return (new ClassificationResource($classification))
            ->additional([
                'guidance' => $this->guidancePayload(
                    $request,
                    $classification,
                    $guidanceService
                ),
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

        /**
     * Retrieve guidance for one specific saved classification.
     */
    public function guidance(
        Request $request,
        Plantation $plantation,
        Classification $classification,
        ClassificationGuidanceService $guidanceService
    ) {
        $this->authorizeRecord(
            $request,
            $plantation,
            $classification
        );

        return response()->json(
            $this->guidancePayload(
                $request,
                $classification,
                $guidanceService
            )
        );
    }

    /**
     * Build the automatic guidance response.
     *
     * Guidance failures must not turn a successfully saved classification
     * into a failed upload that could cause duplicate submissions.
     *
     * @return array<string, mixed>
     */
    private function guidancePayload(
        Request $request,
        Classification $classification,
        ClassificationGuidanceService $service
    ): array {
        $locale = $this->language($request);
        $user = $request->user('api');

        if (
            ! $user
            || ! $user->tokenCan(Abilities::ViewGuidance)
            || ! $user->tokenCan(Abilities::ViewAdvisor)
        ) {
            return [
                'data' => [],
                'context' => [
                    'classificationId' => (string) $classification->getKey(),
                    'status' => 'not_authorized',
                    'message' => trans('leaf.not_authorized', [], $locale),
                ],
            ];
        }

        try {
            $result = $service->forClassification($classification, $locale);
            $items = GuidanceResource::collection($result['guidance'])->resolve($request);

            foreach ($items as &$item) {
                $attributes = &$item['attributes'];
                $fingerprint = hash('sha256', json_encode([
                    $item['id'], $attributes['title'], $attributes['guidanceText'],
                    $attributes['sourceReference'], $attributes['reviewedBy'],
                    $attributes['reviewedAt'],
                ], JSON_THROW_ON_ERROR));
                $attributes['sourceRevision'] = $fingerprint;
                $translation = $locale === 'fil'
                    ? config('leaf_guidance.fil.'.$fingerprint)
                    : null;

                if (is_array($translation)
                    && is_string($translation['title'] ?? null)
                    && trim($translation['title']) !== ''
                    && is_string($translation['guidanceText'] ?? null)
                    && trim($translation['guidanceText']) !== '') {
                    $attributes['title'] = $translation['title'];
                    $attributes['guidanceText'] = $translation['guidanceText'];
                    $attributes['contentLanguage'] = 'fil';
                } else {
                    $attributes['contentLanguage'] = 'source';
                }
            }
            unset($item, $attributes);

            return [
                'data' => $items,

                'context' => $result['context'],
            ];
        } catch (Throwable $exception) {
            report($exception);

            return [
                'data' => [],
                'context' => [
                    'classificationId' => (string) $classification->getKey(),
                    'status' => 'temporarily_unavailable',
                    'message' => trans('leaf.temporarily_unavailable', [], $locale),
                ],
            ];
        }      
    }
    
    private function language(Request $request): string
    {
        return in_array($request->query('lang'), ['fil', 'tl'], true) ? 'fil' : 'en';
    }

    /**
     * Display a private classification image.
     */
    public function image(
        \Illuminate\Http\Request $request,
        \App\Models\Plantation $plantation,
        \App\Models\Classification $classification
    ) {
        abort_unless(
            (string) $classification->plantation_id
                === (string) $plantation->getKey(),
            404
        );

        \Illuminate\Support\Facades\Gate::forUser(
            $request->user('api')
        )->authorize('view', $classification);

        $path = (string) $classification->image_storage_path;

        abort_unless(
            preg_match(
                '/\Aclassifications\/[a-f0-9-]{36}\.(jpg|png|webp)\z/',
                $path
            ) === 1,
            404
        );

        $disk = \Illuminate\Support\Facades\Storage::disk('leaf_images');

        abort_unless($disk->exists($path), 404);

        return response()->file($disk->path($path), [
            'Cache-Control' => 'private, no-store',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}