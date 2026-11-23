<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('audit_events', function (Blueprint $table): void {
            $table->id();
            $table->unsignedBigInteger('actor_id')->nullable();
            $table->string('category', 16);
            $table->string('action', 120);
            $table->string('method', 8);
            $table->unsignedSmallInteger('http_status');
            $table->json('resource_ids')->nullable();
            $table->timestamp('occurred_at');
            $table->index(['category', 'id']);
            $table->index(['actor_id', 'id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_events');
    }
};
