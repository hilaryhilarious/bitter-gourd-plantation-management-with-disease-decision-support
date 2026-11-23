<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $activityTypes = DB::table('activity_types');
        if (! (clone $activityTypes)->where('activity_name', 'Fertilizer application')->exists()) {
            $activityTypes->where('activity_name', 'Fertilization')
                ->update(['activity_name' => 'Fertilizer application']);
        }
    }
};
