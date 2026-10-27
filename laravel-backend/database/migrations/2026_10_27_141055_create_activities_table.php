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
        Schema::create('activities', function (Blueprint $table) {
            $table->id('activity_id');

            $table->unsignedBigInteger('plantation_id');
            $table->unsignedBigInteger('activity_type_id');

            $table->dateTime('scheduled_at');
            $table->dateTime('completed_at')->nullable();

            $table->enum('status', [
                'planned',
                'completed',
                'cancelled',
            ])->default('planned');

            $table->text('notes')->nullable();

            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index(
                ['plantation_id', 'scheduled_at'],
                'idx_activities_plantation_date'
            );

            $table->index(
                ['plantation_id', 'status', 'scheduled_at'],
                'idx_activities_plantation_status_date'
            );

            $table->index(
                'activity_type_id',
                'idx_activities_type'
            );

            $table->foreign('plantation_id')
                ->references('plantation_id')
                ->on('plantations')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('activity_type_id')
                ->references('activity_type_id')
                ->on('activity_types')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE activities
            ADD CONSTRAINT chk_activity_completion
            CHECK (
                (
                    status = 'completed'
                    AND completed_at IS NOT NULL
                )
                OR
                (
                    status IN ('planned', 'cancelled')
                    AND completed_at IS NULL
                )
            )
        ");
    }
    /**
         * Reverse the migrations.
         */
    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};
