<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('classifications', function (Blueprint $table) {
            $table->id('classification_id');

            $table->unsignedBigInteger('plantation_id');
            $table->unsignedBigInteger('model_class_id');

            $table->string('image_storage_path', 500);
            $table->decimal('confidence_score', 6, 5);

            $table->enum('review_status', [
                'pending',
                'reviewed',
            ])->default('pending');

            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->dateTime('reviewed_at')->nullable();
            $table->text('review_notes')->nullable();

            $table->dateTime('classified_at');

            $table->index(
                ['plantation_id', 'classified_at'],
                'idx_classifications_plantation_date'
            );

            $table->index(
                ['review_status', 'classified_at'],
                'idx_classifications_review_date'
            );

            $table->index(
                'model_class_id',
                'idx_classifications_model_class'
            );

            $table->index(
                'reviewed_by',
                'idx_classifications_reviewer'
            );

            $table->foreign('plantation_id')
                ->references('plantation_id')
                ->on('plantations')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('model_class_id')
                ->references('model_class_id')
                ->on('model_classes')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('reviewed_by')
                ->references('id')
                ->on('users')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE classifications
            ADD CONSTRAINT chk_classification_confidence
            CHECK (confidence_score BETWEEN 0 AND 1)
        ");

        DB::statement("
            ALTER TABLE classifications
            ADD CONSTRAINT chk_classification_review
            CHECK (
                (
                    review_status = 'pending'
                    AND reviewed_by IS NULL
                    AND reviewed_at IS NULL
                )
                OR
                (
                    review_status = 'reviewed'
                    AND reviewed_by IS NOT NULL
                    AND reviewed_at IS NOT NULL
                )
            )
        ");
    }
    
    /**
         * Reverse the migrations.
         */
    public function down(): void
    {
        Schema::dropIfExists('classifications');
    }
};

    
    