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
        Schema::create('model_classes', function (Blueprint $table) {
            $table->id('model_class_id');

            $table->unsignedBigInteger('model_id');
            $table->unsignedBigInteger('class_id');

            $table->integer('output_index');

            $table->unique(
                ['model_id', 'output_index'],
                'uq_model_output'
            );

            $table->unique(
                ['model_id', 'class_id'],
                'uq_model_class'
            );

            $table->index('class_id', 'idx_model_classes_class');

            $table->foreign('model_id')
                ->references('model_id')
                ->on('model_versions')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('class_id')
                ->references('class_id')
                ->on('disease_classes')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE model_classes
            ADD CONSTRAINT chk_model_output_index
            CHECK (output_index >= 0)
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('model_classes');
    }
};
