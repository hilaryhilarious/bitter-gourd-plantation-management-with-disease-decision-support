<?php

namespace App\Services;

use App\Models\Classification;
use App\Models\ModelVersion;
use App\Models\Plantation;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Http\Exceptions\HttpResponseException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class ClassificationService
{
    /**
     * Create a new service instance.
     */
    public function __construct(
        private LeafInferenceService $inference,
        private LeafImageStorageService $images
    ) {
        //
    }

    /**
     * Classify an image and preserve the original prediction.
     */
    public function classify(
        User $user,
        Plantation $plantation,
        UploadedFile $image,
        string $locale = 'en'
    ): Classification {
        Gate::forUser($user)->authorize(
            'store',
            [Classification::class, $plantation]
        );

        $prediction = $this->inference->predict($image);
        if ($prediction['accepted'] === false) {
            $reason = $prediction['reason'];
            $message = trans('leaf.'.$reason, [], $locale);

            throw new HttpResponseException(response()->json([
                'accepted' => false,
                'retake' => true,
                'reason' => $reason,
                'message' => $message,
                'errors' => ['image' => [$message]],
            ], 422));
        }

        $storedPath = null;

        try {
            return DB::transaction(function () use (
                $user,
                $plantation,
                $image,
                $prediction,
                &$storedPath
            ): Classification {
                $actor = User::query()
                    ->lockForUpdate()
                    ->findOrFail($user->getKey());

                $parent = Plantation::query()
                    ->lockForUpdate()
                    ->findOrFail($plantation->getKey());

                Gate::forUser($actor)->authorize(
                    'store',
                    [Classification::class, $parent]
                );

                $version = ModelVersion::query()
                    ->lockForUpdate()
                    ->find(config('ai.model_version_id'));

                $expectedVersion = 'effb0-'.substr(
                    $prediction['modelSha256'],
                    0,
                    16
                );

                if (
                    $version === null
                    || $version->version_name !== $expectedVersion
                    || $version->deployed_at === null
                    || (int) $version->input_width !== 224
                    || (int) $version->input_height !== 224
                ) {
                    throw new HttpException(
                        503,
                        'The registered model does not match inference.'
                    );
                }

                $mappings = $version->modelClasses()
                    ->with('diseaseClass')
                    ->orderBy('output_index')
                    ->get();

                if ($mappings->count() !== 4) {
                    throw new HttpException(
                        503,
                        'The registered model mapping is incomplete.'
                    );
                }

                foreach ($mappings->values() as $index => $mapping) {
                    if (
                        (int) $mapping->output_index !== $index
                        || $mapping->model_label
                            !== $prediction['probabilities'][$index]['modelLabel']
                    ) {
                        throw new HttpException(
                            503,
                            'The registered class order is incorrect.'
                        );
                    }
                }

                $selected = $mappings->first(
                    fn ($mapping): bool =>
                        (int) $mapping->output_index
                        === (int) $prediction['outputIndex']
                );

                if (
                    $selected === null
                    || $selected->diseaseClass === null
                    || ! $selected->diseaseClass->is_active
                ) {
                    throw new HttpException(
                        503,
                        'The predicted class is unavailable.'
                    );
                }

                $storedPath = $this->images->store($image);

                $classification = new Classification();

                // These values come from the server, never the client.
                $classification->forceFill([
                    'plantation_id' => $parent->getKey(),
                    'model_class_id' => $selected->getKey(),
                    'image_storage_path' => $storedPath,
                    'confidence_score' => $prediction['confidenceScore'],
                    'inference_metadata' => [
                        'status' => $prediction['is_confident'] ? 'classified' : 'low_confidence',
                        'probabilities' => $prediction['probabilities'],
                        'validatorScore' => (float) $prediction['validator_score'],
                        'validatorVersion' => $prediction['validator_version'],
                        'inferenceMs' => (float) $prediction['inference_ms'],
                        'submittedBy' => $actor->getKey(),
                    ],
                    'classified_at' => now(),
                    'review_status' => 'pending',
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                    'review_notes' => null,
                ]);

                $classification->save();

                return $classification->load([
                    'modelClass.modelVersion',
                    'modelClass.diseaseClass',
                ]);
            });
        } catch (Throwable $exception) {
            if ($storedPath !== null) {
                try {
                    $deleted = Storage::disk('leaf_images')
                        ->delete($storedPath);

                    if (! $deleted) {
                        report(new \RuntimeException(
                            'Failed to remove an uncommitted leaf image: '
                            .$storedPath
                        ));
                    }
                } catch (Throwable $cleanupException) {
                    report($cleanupException);
                }
            }

            throw $exception;
        }
    }

    /**
     * Record one owner review without changing the prediction.
     */
    public function review(
        User $user,
        Classification $classification,
        string $notes
    ): Classification {
        return DB::transaction(function () use (
            $user,
            $classification,
            $notes
        ): Classification {
            $actor = User::query()
                ->lockForUpdate()
                ->findOrFail($user->getKey());

            $parent = Plantation::query()
                ->lockForUpdate()
                ->findOrFail($classification->plantation_id);

            $record = $parent->classifications()
                ->lockForUpdate()
                ->findOrFail($classification->getKey());

            Gate::forUser($actor)->authorize('review', $record);

            if ($record->review_status === 'reviewed') {
                throw new HttpException(
                    409,
                    'This classification has already been reviewed.'
                );
            }

            $record->forceFill([
                'review_status' => 'reviewed',
                'reviewed_by' => $actor->getKey(),
                'reviewed_at' => now(),
                'review_notes' => $notes,
            ])->save();

            return $record->load([
                'modelClass.modelVersion',
                'modelClass.diseaseClass',
            ]);
        });
    }
}