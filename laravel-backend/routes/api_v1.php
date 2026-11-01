<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\PlantationController;
use App\Http\Middleware\EnsureAccountIsActive;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\CaretakerController;
use App\Http\Controllers\Api\V1\UserPlantationsController;
use App\Http\Controllers\Api\V1\UserController;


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

    // List, create, and delete plantations belonging to a specific user.
    Route::apiResource('users.plantations', UserPlantationsController::class)
        ->only(['index', 'store', 'destroy'])
        ->scoped();

    // Replace all editable fields of that user's plantation.
    Route::put(
        'users/{user}/plantations/{plantation}',
        [UserPlantationsController::class, 'replace']
    )
        ->scopeBindings()
        ->name('users.plantations.replace');

    // Update only submitted fields of that user's plantation.
    Route::patch(
        'users/{user}/plantations/{plantation}',
        [UserPlantationsController::class, 'update']
    )
        ->scopeBindings()
        ->name('users.plantations.update');
        

    // Owner-only account management, enforced by UserPolicy.
    Route::apiResource('users', UserController::class)
        ->only(['index', 'show', 'store', 'destroy']);

    Route::put(
        'users/{user}',
        [UserController::class, 'replace']
    )->name('users.replace');

    Route::patch(
        'users/{user}',
        [UserController::class, 'update']
    )->name('users.update');
});