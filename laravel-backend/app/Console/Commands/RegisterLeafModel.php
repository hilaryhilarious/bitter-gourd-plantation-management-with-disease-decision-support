<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Throwable;

class RegisterLeafModel extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'gourdian:register-leaf-model';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description =
        'Register the verified EfficientNetB0 model and class mappings';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        try {
            $modelPath = (string) config('ai.model_path');
            $classesPath = base_path('ai/models/BEST_MODEL_classes.json');

            if (! is_file($modelPath) || ! is_file($classesPath)) {
                throw new RuntimeException(
                    'The model file or class mapping file is missing.'
                );
            }

            $labels = json_decode(
                file_get_contents($classesPath),
                true,
                512,
                JSON_THROW_ON_ERROR
            );

            $expectedLabels = [
                'Downey mildew',
                'Fresh leaf',
                'Fusarium wilt',
                'Mosaic virus',
            ];

            if (
                $labels !== $expectedLabels
                || config('ai.labels') !== $expectedLabels
            ) {
                throw new RuntimeException(
                    'The class labels or their order do not match.'
                );
            }

            $hash = hash_file('sha256', $modelPath);

            if ($hash === false) {
                throw new RuntimeException(
                    'The model fingerprint could not be calculated.'
                );
            }

            // The fingerprint identifies the exact model file.
            $versionName = 'effb0-'.substr($hash, 0, 16);

            $displayNames = [
                'Downy Mildew',
                'Healthy Leaf',
                'Fusarium Wilt',
                'Mosaic Virus',
            ];

            $modelId = DB::transaction(function () use (
                $versionName,
                $expectedLabels,
                $displayNames
            ): int {
                $existing = DB::table('model_versions')
                    ->where('version_name', $versionName)
                    ->lockForUpdate()
                    ->first();

                $isNew = $existing === null;

                if ($existing !== null) {
                    if (
                        abs((float) $existing->review_threshold - 0.85)
                            > 0.000001
                        || (int) $existing->input_width !== 224
                        || (int) $existing->input_height !== 224
                    ) {
                        throw new RuntimeException(
                            'This model is already registered with '
                            .'different settings. Existing history '
                            .'was not changed.'
                        );
                    }

                    $modelId = (int) $existing->model_id;
                } else {
                    $modelId = DB::table('model_versions')->insertGetId(
                        [
                            'version_name' => $versionName,
                            'model_file_path' =>
                                'ai/models/BEST_MODEL.keras',
                            'input_width' => 224,
                            'input_height' => 224,
                            'preprocessing_description' =>
                                'EXIF transpose; RGB; Pillow bilinear '
                                .'resize to 224x224; float32 pixels '
                                .'0-255; embedded model rescaling '
                                .'and normalization.',
                            'review_threshold' => 0.85,
                            'trained_at' => null,
                            'deployed_at' => now(),
                            'created_at' => now(),
                        ],
                        'model_id'
                    );
                }

                if (
                    ! $isNew
                    && DB::table('model_classes')
                        ->where('model_id', $modelId)
                        ->count() !== 4
                ) {
                    throw new RuntimeException(
                        'The existing model does not have exactly '
                        .'four mappings. No mappings were changed.'
                    );
                }

                foreach ($expectedLabels as $index => $modelLabel) {
                    $diseaseClass = DB::table('disease_classes')
                        ->where('class_name', $displayNames[$index])
                        ->first();

                    if ($diseaseClass === null) {
                        if (! $isNew) {
                            throw new RuntimeException(
                                'An existing disease-class mapping '
                                .'does not match the verified labels.'
                            );
                        }

                        $classId = DB::table('disease_classes')
                            ->insertGetId(
                                [
                                    'class_name' => $displayNames[$index],
                                    'description' => null,
                                    'symptoms' => null,
                                    'is_active' => true,
                                ],
                                'class_id'
                            );
                    } else {
                        if (! $diseaseClass->is_active) {
                            throw new RuntimeException(
                                'A required disease class is inactive: '
                                .$displayNames[$index]
                            );
                        }

                        $classId = (int) $diseaseClass->class_id;
                    }

                    if ($isNew) {
                        DB::table('model_classes')->insert([
                            'model_id' => $modelId,
                            'class_id' => $classId,
                            'output_index' => $index,
                            'model_label' => $modelLabel,
                        ]);

                        continue;
                    }

                    $mapping = DB::table('model_classes')
                        ->where('model_id', $modelId)
                        ->where('output_index', $index)
                        ->first();

                    if (
                        $mapping === null
                        || (int) $mapping->class_id !== $classId
                        || $mapping->model_label !== $modelLabel
                    ) {
                        throw new RuntimeException(
                            'Existing output mappings conflict with '
                            .'the verified model. Nothing was changed.'
                        );
                    }
                }

                return (int) $modelId;
            });

            $this->info('Model registration verified successfully.');

            $this->table(
                ['Output index', 'Model label', 'Display name'],
                array_map(
                    fn (int $index): array => [
                        $index,
                        $expectedLabels[$index],
                        $displayNames[$index],
                    ],
                    array_keys($expectedLabels)
                )
            );

            $this->line('Confidence threshold: 85%');
            $this->line('Model SHA-256: '.$hash);
            $this->newLine();
            $this->info('Add this value to your .env:');
            $this->line('AI_MODEL_VERSION_ID='.$modelId);

            return self::SUCCESS;
        } catch (Throwable $exception) {
            $this->error($exception->getMessage());

            return self::FAILURE;
        }
    }
}