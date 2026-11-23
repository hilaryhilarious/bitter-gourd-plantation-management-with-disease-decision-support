<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('classifications', function (Blueprint $table): void {
            $table->json('inference_metadata')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('classifications', function (Blueprint $table): void {
            $table->dropColumn('inference_metadata');
        });
    }
};
