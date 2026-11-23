<?php

namespace App\Services;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;

class LeafInferenceService
{
    /**
     * Send an image to the inference service.
     *
     * @return array<string, mixed>
     */
    public function predict(UploadedFile $image): array
    {
        Validator::make(
            ['image' => $image],
            [
                'image' => [
                    'required',
                    'file',
                    'image',
                    'mimes:jpg,jpeg,png,webp',
                    'max:10240',
                ],
            ]
        )->validate();

        $url = rtrim((string) config('ai.url'), '/');
        $key = (string) config('ai.key');
        $modelPath = (string) config('ai.model_path');

                if (
            ! in_array($url, [
                'http://127.0.0.1:8001',
                'https://siamese-usage-slug.ngrok-free.dev',
            ], true)
            || $key === ''
            || ! is_file($modelPath)
        ) {
            throw new HttpException(
                503,
                'The classification service is not configured.'
            );
        }

        $stream = fopen($image->getPathname(), 'rb');

        if ($stream === false) {
            throw new HttpException(
                503,
                'The uploaded image could not be read.'
            );
        }

        try {
            $response = Http::acceptJson()
                ->withHeaders([
                    'X-API-Key' => $key,
                ])
                ->withOptions(['allow_redirects' => false])
                ->connectTimeout(5)
                ->timeout((int) config('ai.timeout', 60))
                ->attach(
                    'image',
                    $stream,
                    'leaf.'.$image->extension(),
                    [
                        'Content-Type' => $image->getMimeType(),
                    ]
                )
                ->post($url.'/predict');
        } catch (ConnectionException $exception) {
            throw new HttpException(
                503,
                'The classification service is unavailable.',
                $exception
            );
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }

        if (in_array($response->status(), [413, 422], true)) {
            $allowedMessages = [
                'The image is empty.',
                'The image must not exceed 10 MB.',
                'Use a JPEG, PNG, or WebP image.',
                'The image exceeds 20 megapixels.',
                'The image is invalid or too large.',
		'The image was not recognized as a bitter-gourd leaf. Please upload a clear photo of a bitter-gourd leaf.',
            ];

            $detail = $response->json('detail');

            $message = is_string($detail)
                && in_array($detail, $allowedMessages, true)
                    ? $detail
                    : 'The uploaded image could not be validated.';

            throw ValidationException::withMessages([
                'image' => [$message],
            ]);
        }


        if (! $response->successful()) {
            throw new HttpException(
                503,
                'The classification service could not process the image.'
            );
        }

        $result = $response->json();

        if (! is_array($result)) {
            $this->invalidResponse();
        }

        if (($result['accepted'] ?? null) === false) {
            if (! in_array($result['reason'] ?? null, [
                'too_small', 'too_dark', 'too_bright', 'too_blurry',
                'not_bitter_gourd_leaf',
            ], true)) {
                $this->invalidResponse();
            }

            return $result;
        }

        $this->validateResult($result, $modelPath);

        return $result;
    }

    /**
     * Validate the prediction and its model identity.
     *
     * @param array<string, mixed> $result
     */
    private function validateResult(
        array $result,
        string $modelPath
    ): void {
        if (($result['accepted'] ?? null) !== true
            || ! is_bool($result['is_confident'] ?? null)) {
            $this->invalidResponse();
        }

        $validator = Validator::make($result, [
            'validator_score' => ['required', 'numeric', 'between:0,1'],
            'validator_version' => ['required', 'in:leaf-validator-v1'],
            'inference_ms' => ['required', 'numeric', 'min:0'],
            'outputIndex' => ['required', 'integer', 'between:0,3'],
            'modelLabel' => ['required', 'string'],
            'displayName' => ['required', 'string'],
            'confidenceScore' => ['required', 'numeric', 'between:0,1'],
            'modelSha256' => ['required', 'string', 'regex:/^[a-f0-9]{64}$/'],
            'probabilities' => ['required', 'array', 'list', 'size:4'],
            'probabilities.*.outputIndex' => [
                'required', 'integer', 'between:0,3',
            ],
            'probabilities.*.modelLabel' => ['required', 'string'],
            'probabilities.*.probability' => [
                'required', 'numeric', 'between:0,1',
            ],
        ]);

        if ($validator->fails()) {
            $this->invalidResponse();
        }

        $expectedHash = hash_file('sha256', $modelPath);

        if (
            $expectedHash === false
            || ! hash_equals($expectedHash, $result['modelSha256'])
        ) {
            throw new HttpException(
                503,
                'The inference model does not match the configured model.'
            );
        }

        $labels = config('ai.labels');
        $scores = [];

        foreach ($result['probabilities'] as $index => $item) {
            if (
                (int) $item['outputIndex'] !== $index
                || $item['modelLabel'] !== $labels[$index]
            ) {
                $this->invalidResponse();
            }

            $scores[] = (float) $item['probability'];
        }

        $outputIndex = (int) $result['outputIndex'];
        $confidence = (float) $result['confidenceScore'];

        if (
            abs(array_sum($scores) - 1.0) > 0.001
            || $result['modelLabel'] !== $labels[$outputIndex]
            || abs($confidence - $scores[$outputIndex]) > 0.00001
            || $scores[$outputIndex] < max($scores)
        ) {
            $this->invalidResponse();
        }
    }

    /**
     * Reject an unexpected inference response.
     */
    private function invalidResponse(): never
    {
        throw new HttpException(
            503,
            'The classification service returned an invalid prediction.'
        );
    }
}