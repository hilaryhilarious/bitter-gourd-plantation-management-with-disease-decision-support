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
        Schema::create('disease_guidance', function (Blueprint $table) {
            $table->unsignedBigInteger('class_id');
            $table->unsignedBigInteger('guidance_id');

            $table->primary(['class_id', 'guidance_id']);

            $table->index(
                'guidance_id',
                'idx_disease_guidance_guidance'
            );

            $table->foreign('class_id')
                ->references('class_id')
                ->on('disease_classes')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('guidance_id')
                ->references('guidance_id')
                ->on('guidance')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('disease_guidance');
    }
};
