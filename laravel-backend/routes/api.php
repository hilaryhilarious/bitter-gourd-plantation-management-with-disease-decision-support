<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Models\Plantation;


Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Temporary local endpoint for Activity 6.
Route::get('/plantations', function () {
    abort_unless(app()->environment('local'), 404);

    return Plantation::query()
        ->limit(100)
        ->get();
});
