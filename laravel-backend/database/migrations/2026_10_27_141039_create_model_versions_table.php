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
        Schema::create('model_versions', function (Blueprint $table) {
            $table->id('model_id');

            $table->string('version_name', 50)->unique();
            $table->string('model_file_path', 500);

            $table->integer('input_width')->default(224);
            $table->integer('input_height')->default(224);

            $table->text('preprocessing_description');
            $table->decimal('review_threshold', 6, 5);

            $table->dateTime('trained_at')->nullable();
            $table->dateTime('deployed_at')->nullable();
            $table->dateTime('created_at');
        });

        DB::statement("
            ALTER TABLE model_versions
            ADD CONSTRAINT chk_model_width
            CHECK (input_width > 0)
        ");

        DB::statement("
            ALTER TABLE model_versions
            ADD CONSTRAINT chk_model_height
            CHECK (input_height > 0)
        ");

        DB::statement("
            ALTER TABLE model_versions
            ADD CONSTRAINT chk_model_threshold
            CHECK (review_threshold BETWEEN 0 AND 1)
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('model_versions');
    }
};
