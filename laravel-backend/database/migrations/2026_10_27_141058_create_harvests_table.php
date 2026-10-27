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
        Schema::create('harvests', function (Blueprint $table) {
            $table->id('harvest_id');

            $table->unsignedBigInteger('plantation_id');

            $table->date('harvest_date');
            $table->decimal('quantity_kg', 12, 3);
            $table->text('notes')->nullable();

            $table->dateTime('created_at');
            $table->dateTime('updated_at');

            $table->index(
                ['plantation_id', 'harvest_date'],
                'idx_harvests_plantation_date'
            );

            $table->foreign('plantation_id')
                ->references('plantation_id')
                ->on('plantations')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE harvests
            ADD CONSTRAINT chk_harvest_quantity
            CHECK (quantity_kg > 0)
        ");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('harvests');
    }
};
