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
        Schema::create('activity_guidance', function (Blueprint $table) {
            $table->unsignedBigInteger('activity_type_id');
            $table->unsignedBigInteger('guidance_id');

            $table->primary([
                'activity_type_id',
                'guidance_id',
            ]);

            $table->index(
                'guidance_id',
                'idx_activity_guidance_guidance'
            );

            $table->foreign('activity_type_id')
                ->references('activity_type_id')
                ->on('activity_types')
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
        Schema::dropIfExists('activity_guidance');
    }
};
