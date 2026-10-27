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
        Schema::create('roles', function (Blueprint $table) {
            $table->id('role_id');
            $table->string('role_name', 30)->unique();
        });

        DB::statement("
            ALTER TABLE roles
            ADD CONSTRAINT chk_roles_name
            CHECK (role_name IN ('caretaker', 'owner'))
        ");

        DB::table('roles')->insert([
            ['role_name' => 'caretaker'],
            ['role_name' => 'owner'],
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('roles');
    }
};
