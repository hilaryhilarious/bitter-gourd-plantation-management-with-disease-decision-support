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
        foreach ([
            'id',
            'user_id',
            'name',
            'location',
            'variety',
            'planting_date',
            'expected_harvest_date',
            'status',
        ] as $column) {
            if (!Schema::hasColumn('plantations', $column)) {
                throw new RuntimeException(
                    "Expected plantations.{$column} is missing."
                );
            }
        }

        if (DB::table('plantations')->exists()) {
            if (!Schema::hasColumn('plantations', 'area_sqm')) {
                throw new RuntimeException(
                    'Add area_sqm and complete existing plantation areas first.'
                );
            }

            if (
                DB::table('plantations')
                    ->whereNull('area_sqm')
                    ->orWhere('area_sqm', '<=', 0)
                    ->exists()
            ) {
                throw new RuntimeException(
                    'Every existing plantation needs a positive area_sqm.'
                );
            }
        }

        if (
            DB::table('plantations')
                ->whereRaw('expected_harvest_date < planting_date')
                ->exists()
        ) {
            throw new RuntimeException(
                'Expected harvest cannot precede planting.'
            );
        }

        if (
            DB::table('plantations')
                ->whereRaw(
                    'CHAR_LENGTH(name) > 150 OR CHAR_LENGTH(variety) > 100'
                )
                ->exists()
        ) {
            throw new RuntimeException(
                'Existing plantation names or varieties exceed target lengths.'
            );
        }

        if (
            DB::table('plantations')
                ->whereNull('variety')
                ->orWhereRaw("TRIM(variety) = ''")
                ->exists()
        ) {
            throw new RuntimeException(
                'Complete existing plantation varieties first.'
            );
        }

        if (
            DB::table('plantations')
                ->whereNotIn('status', [
                    'active',
                    'completed',
                    'inactive',
                    'archived',
                ])
                ->exists()
        ) {
            throw new RuntimeException(
                'Unexpected plantation status detected.'
            );
        }

        foreach (Schema::getForeignKeys('plantations') as $foreign) {
            if ($foreign['columns'] !== ['user_id']) {
                throw new RuntimeException(
                    'Unexpected plantation foreign key. Review first.'
                );
            }
        }

        foreach (Schema::getForeignKeys('plantations') as $foreign) {
            Schema::table(
                'plantations',
                fn (Blueprint $table) =>
                    $table->dropForeign($foreign['name'])
            );
        }

        foreach (Schema::getIndexes('plantations') as $index) {
            if (
                !$index['primary']
                && !$index['unique']
                && $index['columns'] === ['user_id']
            ) {
                Schema::table(
                    'plantations',
                    fn (Blueprint $table) =>
                        $table->dropIndex($index['name'])
                );
            }
        }

        foreach ([
            'id' => 'plantation_id',
            'user_id' => 'farmer_id',
            'name' => 'plantation_name',
            'location' => 'location_description',
        ] as $old => $new) {
            Schema::table(
                'plantations',
                fn (Blueprint $table) =>
                    $table->renameColumn($old, $new)
            );
        }

        Schema::table('plantations', function (Blueprint $table) {
            $table->unsignedBigInteger('variety_id')->nullable();

            $table->string('plantation_name', 150)->change();

            $table->string('location_description', 255)
                ->nullable()
                ->change();

            $table->string('status', 30)->change();
        });

        if (!Schema::hasColumn('plantations', 'area_sqm')) {
            Schema::table('plantations', function (Blueprint $table) {
                $table->decimal('area_sqm', 12, 2);
            });
        }

        $varieties = DB::table('plantations')
            ->distinct()
            ->pluck('variety');

        foreach ($varieties as $oldName) {
            $name = trim($oldName);

            $varietyId = DB::table('crop_varieties')
                ->where('variety_name', $name)
                ->value('variety_id');

            if (!$varietyId) {
                $varietyId = DB::table('crop_varieties')
                    ->insertGetId([
                        'variety_name' => $name,
                    ], 'variety_id');
            }

            DB::table('plantations')
                ->where('variety', $oldName)
                ->update([
                    'variety_id' => $varietyId,
                ]);
        }

        DB::table('plantations')
            ->where('status', 'inactive')
            ->update([
                'status' => 'archived',
            ]);

        Schema::table('plantations', function (Blueprint $table) {
            $table->unsignedBigInteger('variety_id')
                ->nullable(false)
                ->change();

            $table->decimal('area_sqm', 12, 2)
                ->nullable(false)
                ->change();

            $table->enum('status', [
                'active',
                'completed',
                'archived',
            ])->default('active')->change();

            $table->dropColumn('variety');

            $table->index(
                ['farmer_id', 'status'],
                'idx_plantations_farmer_status'
            );

            $table->index(
                'variety_id',
                'idx_plantations_variety'
            );

            $table->foreign('farmer_id')
                ->references('id')
                ->on('users')
                ->restrictOnDelete()
                ->restrictOnUpdate();

            $table->foreign('variety_id')
                ->references('variety_id')
                ->on('crop_varieties')
                ->restrictOnDelete()
                ->restrictOnUpdate();
        });

        DB::statement("
            ALTER TABLE plantations
            ADD CONSTRAINT chk_plantations_area
            CHECK (area_sqm > 0)
        ");

        DB::statement("
            ALTER TABLE plantations
            ADD CONSTRAINT chk_plantations_dates
            CHECK (
                expected_harvest_date IS NULL
                OR expected_harvest_date >= planting_date
            )
        ");
    }

    /**
         * Reverse the migrations.
         */
    public function down(): void
    {
        throw new RuntimeException(
            'This migration converts existing records. '
            .'Use a reviewed forward migration or restore the database backup.'
        );
    }
};