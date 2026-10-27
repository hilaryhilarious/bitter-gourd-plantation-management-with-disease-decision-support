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
    Schema::create('disease_classes', function (Blueprint $table) {
        $table->id('class_id');
        $table->string('class_name', 100)->unique();

        $table->text('description')->nullable();
        $table->text('symptoms')->nullable();

        $table->boolean('is_active')->default(true);
    });
}

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('disease_classes');
    }
};
