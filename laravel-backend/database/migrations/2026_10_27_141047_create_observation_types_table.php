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
        Schema::create('observation_types', function (Blueprint $table) {
            $table->id('observation_type_id');

            $table->enum('category', [
                'pest',
                'plant_health',
            ]);

            $table->string('observation_name', 150);
            $table->text('description')->nullable();

            $table->unique(
                ['category', 'observation_name'],
                'uq_observation_category_name'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('observation_types');
    }
};
