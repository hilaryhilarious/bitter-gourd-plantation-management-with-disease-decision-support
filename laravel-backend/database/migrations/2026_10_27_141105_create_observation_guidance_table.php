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
        Schema::create('observation_guidance', function (Blueprint $table) {
            $table->unsignedBigInteger('observation_type_id');
            $table->unsignedBigInteger('guidance_id');

            $table->enum('minimum_severity', [
                'low',
                'moderate',
                'high',
            ])->default('low');

            $table->primary([
                'observation_type_id',
                'guidance_id',
            ]);

            $table->index(
                'guidance_id',
                'idx_observation_guidance_guidance'
            );

            $table->foreign('observation_type_id')
                ->references('observation_type_id')
                ->on('observation_types')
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
        Schema::dropIfExists('observation_guidance');
    }
};
