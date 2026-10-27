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
        $caretakerRoleId = DB::table('roles')
            ->where('role_name', 'caretaker')
            ->value('role_id');

        if (!$caretakerRoleId) {
            throw new RuntimeException('Caretaker role is missing.');
        }

        foreach ([
            'role_id',
            'municipality',
            'contact_number',
            'status',
        ] as $column) {
            if (Schema::hasColumn('users', $column)) {
                throw new RuntimeException(
                    "users.{$column} already exists. Review before migrating."
                );
            }
        }

        if (
            DB::table('users')
                ->whereRaw(
                    'CHAR_LENGTH(name) > 150 OR CHAR_LENGTH(email) > 150'
                )
                ->exists()
        ) {
            throw new RuntimeException(
                'An existing name or email exceeds 150 characters.'
            );
        }

        Schema::table('users', function (Blueprint $table) {
            $table->unsignedBigInteger('role_id')->nullable();

            $table->string('municipality', 100)->nullable();
            $table->string('contact_number', 25)->nullable();

            $table->enum('status', [
                'active',
                'inactive',
            ])->default('active');

            $table->string('name', 150)->change();
            $table->string('email', 150)->change();
        });

        DB::table('users')->update([
            'role_id' => $caretakerRoleId,
        ]);

        Schema::table('users', function (Blueprint $table) 
        {
            $table->unsignedBigInteger('role_id')
                ->nullable(false)
                ->change();

            $table->index(
                ['role_id', 'status'],
                'idx_users_role_status'
            );

            $table->foreign('role_id')
                ->references('role_id')
                ->on('roles')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });
    }


    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
    Schema::table('users', function (Blueprint $table) {
        $table->dropForeign(['role_id']);
        $table->dropIndex('idx_users_role_status');

        $table->dropColumn([
            'role_id',
            'municipality',
            'contact_number',
            'status',
        ]);

        $table->string('name', 255)->change();
        $table->string('email', 255)->change();
    });
}
};
