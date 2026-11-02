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
        Schema::table('model_classes', function (Blueprint $table) {
            $table->string('model_label', 150)
                ->nullable()
                ->after('output_index');

            $table->unique(
                ['model_id', 'model_label'],
                'model_classes_model_label_unique'
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('model_classes', function (Blueprint $table) {
            $table->dropUnique('model_classes_model_label_unique');

            $table->dropColumn('model_label');
        });
    }
};