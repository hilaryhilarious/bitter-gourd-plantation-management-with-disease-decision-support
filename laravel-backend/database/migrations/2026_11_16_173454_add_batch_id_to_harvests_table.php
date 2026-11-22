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
        Schema::table('harvests', function (Blueprint $table) {
            $table->unsignedBigInteger('batch_id')->nullable();

            $table->foreign('batch_id')
                ->references('batch_id')
                ->on('planting_batches')
                ->restrictOnDelete();

            $table->index(['batch_id', 'harvest_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('harvests', function (Blueprint $table) {
            $table->dropForeign(['batch_id']);
            $table->dropIndex(['batch_id', 'harvest_date']);
            $table->dropColumn('batch_id');
        });
    }
};
