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
        Schema::create('guidance', function (Blueprint $table) {
            $table->id('guidance_id');

            $table->string('title', 150);

            $table->enum('category', [
                'general',
                'disease',
                'pest',
                'plant_health',
                'maintenance',
                'harvest',
            ]);

            $table->text('guidance_text');
            $table->text('source_reference');

            $table->unsignedBigInteger('reviewed_by')->nullable();
            $table->dateTime('reviewed_at')->nullable();

            $table->boolean('is_active')->default(false);

            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index(
                ['category', 'is_active'],
                'idx_guidance_category_active'
            );

            $table->index(
                'reviewed_by',
                'idx_guidance_reviewer'
            );

            $table->foreign('reviewed_by')
                ->references('id')
                ->on('users')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE guidance
            ADD CONSTRAINT chk_guidance_review
            CHECK (
                (
                    reviewed_by IS NULL
                    AND reviewed_at IS NULL
                )
                OR
                (
                    reviewed_by IS NOT NULL
                    AND reviewed_at IS NOT NULL
                )
            )
        ");

        DB::statement("
            ALTER TABLE guidance
            ADD CONSTRAINT chk_guidance_publication
            CHECK (
                is_active = 0
                OR (
                    reviewed_by IS NOT NULL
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
        Schema::dropIfExists('guidance');
    }
};
