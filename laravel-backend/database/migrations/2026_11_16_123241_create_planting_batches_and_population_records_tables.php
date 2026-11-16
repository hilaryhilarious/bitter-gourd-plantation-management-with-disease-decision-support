<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
                Schema::create('planting_batches', function (Blueprint $table) {
            $table->id('batch_id');

            $table->foreignId('plantation_id')
                ->constrained('plantations', 'plantation_id')
                ->restrictOnDelete();

            $table->string('plot_label', 100);
            $table->date('planted_at');
            $table->unsignedInteger('seeds_planted');
            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['plantation_id', 'planted_at']);
        });

        Schema::create('plant_population_records', function (Blueprint $table) {
            $table->id('population_record_id');

            $table->foreignId('batch_id')
                ->constrained('planting_batches', 'batch_id')
                ->restrictOnDelete();

            $table->date('recorded_at');
            $table->unsignedInteger('germinated_count');
            $table->unsignedInteger('living_count');
            $table->unsignedInteger('casualty_count');
            $table->text('notes')->nullable();

            $table->timestamps();
            $table->softDeletes();

            $table->index(['batch_id', 'recorded_at']);
        });

    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('plant_population_records');
        Schema::dropIfExists('planting_batches');
    }
};
