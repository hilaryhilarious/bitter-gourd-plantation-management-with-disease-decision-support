<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\PlantationController;
use App\Http\Middleware\EnsureAccountIsActive;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\CaretakerController;
use App\Http\Controllers\Api\V1\UserPlantationsController;

// Public authentication endpoints.
Route::prefix('auth')->group(function () {
    Route::post('register', [
        AuthController::class,
        'register',
    ])->middleware('throttle:6,1');

    Route::post('login', [
        AuthController::class,
        'login',
    ])->middleware('throttle:6,1');
});

// Authenticated, active-account endpoints.
Route::middleware([
    'auth:api',
    EnsureAccountIsActive::class,
])->group(function () {
    Route::prefix('auth')->group(function () {
        Route::get('me', [
            AuthController::class,
            'me',
        ]);

        Route::post('refresh', [
            AuthController::class,
            'refresh',
        ]);

        Route::post('logout', [
            AuthController::class,
            'logout', 
        ]);
    });

    Route::apiResource('plantations', PlantationController::class)
    ->only(['index', 'show', 'store', 'destroy']);

    Route::apiResource('caretakers', CaretakerController::class)
    ->only(['index', 'show']);

    Route::apiResource('users.plantations', UserPlantationsController::class)
    ->only(['index']);

    // Replace all editable plantation fields.
    Route::put(
        'plantations/{plantation}',
        [PlantationController::class, 'replace']
    )->name('plantations.replace');

    // Update only the submitted plantation fields.
    Route::patch(
        'plantations/{plantation}',
        [PlantationController::class, 'update']
    )->name('plantations.update');
});