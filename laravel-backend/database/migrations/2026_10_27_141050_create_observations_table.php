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
        Schema::create('observations', function (Blueprint $table) {
            $table->id('observation_id');

            $table->unsignedBigInteger('plantation_id');
            $table->unsignedBigInteger('observation_type_id');

            $table->enum('severity', [
                'low',
                'moderate',
                'high',
            ]);

            $table->string('affected_area_description', 255)->nullable();
            $table->dateTime('observed_at');

            $table->text('notes')->nullable();
            $table->text('action_taken')->nullable();

            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index(
                ['plantation_id', 'observed_at'],
                'idx_observations_plantation_date'
            );

            $table->index(
                'observation_type_id',
                'idx_observations_type'
            );

            $table->foreign('plantation_id')
                ->references('plantation_id')
                ->on('plantations')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('observation_type_id')
                ->references('observation_type_id')
                ->on('observation_types')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('observations');
    }
};
