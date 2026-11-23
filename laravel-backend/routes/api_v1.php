<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\AuditEventController;
use App\Http\Middleware\RecordAuditEvent;
use App\Http\Controllers\Api\V1\PlantationController;
use App\Http\Middleware\EnsureAccountIsActive;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\V1\CaretakerController;
use App\Http\Controllers\Api\V1\UserPlantationsController;
use App\Http\Controllers\Api\V1\UserController;
use App\Http\Controllers\Api\V1\ObservationController;
use App\Http\Controllers\Api\V1\ActivityController;
use App\Http\Controllers\Api\V1\HarvestController;
use App\Http\Controllers\Api\V1\HarvestProductivityReportController;
use App\Http\Controllers\Api\V1\GuidanceController;
use App\Http\Controllers\Api\V1\PlantationAdvisorController;
use App\Http\Controllers\Api\V1\ClassificationController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\OwnerAnalyticsController;
use App\Http\Controllers\Api\V1\CropVarietyController;
use App\Http\Controllers\Api\V1\MonitoringRecordsController;
use App\Http\Controllers\Api\V1\PlantingBatchController;
use App\Http\Controllers\Api\V1\PlantPopulationRecordController;
use App\Http\Controllers\Api\V1\PlantReplacementRecordController;


// Public authentication endpoints.
Route::prefix('auth')->group(function () {
    Route::post('register', [
        AuthController::class,
        'register',
    ])->middleware(['throttle:6,1', RecordAuditEvent::class.':sessions,register']);

    Route::post('login', [
        AuthController::class,
        'login',
    ])->middleware(['throttle:6,1', RecordAuditEvent::class.':sessions,login']);
});

Route::get('owner-analytics', OwnerAnalyticsController::class)
    ->name('owner-analytics.show');

Route::get('crop-varieties', CropVarietyController::class)
    ->name('crop-varieties.index');

Route::get(
    'plantations/{plantation}/classifications/{classification}/guidance',
    [ClassificationController::class, 'guidance']
)
    ->middleware(['auth:api', EnsureAccountIsActive::class])
    ->scopeBindings()
    ->name('plantations.classifications.guidance');

// Authenticated, active-account endpoints.
Route::middleware([
    'auth:api',
    EnsureAccountIsActive::class,
    RecordAuditEvent::class,
])->group(function () {
    Route::get('audit-events', [AuditEventController::class, 'index'])
        ->name('audit-events.index');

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

    Route::get('monitoring/records', MonitoringRecordsController::class)
    ->name('monitoring.records.index');

    // Must precede plantations/{plantation}.
    Route::get('plantations/trash', [PlantationController::class, 'trash'])
    ->name('plantations.trash');

    Route::apiResource('plantations', PlantationController::class)
    ->only(['index', 'show', 'store', 'destroy']);

    Route::get('plantations/{id}/history', [PlantationController::class, 'history'])
    ->name('plantations.history');

    Route::post('plantations/{id}/restore', [PlantationController::class, 'restore'])
    ->name('plantations.restore');

    Route::apiResource('caretakers', CaretakerController::class)
    ->only(['index', 'show']);

    // List, create, and delete plantations belonging to a specific user.
    Route::apiResource('users.plantations', UserPlantationsController::class)
    ->only(['index', 'store', 'destroy'])
    ->scoped();

    // Replace all editable fields of that user's plantation.
    Route::put('users/{user}/plantations/{plantation}', [UserPlantationsController::class, 'replace'])
    ->scopeBindings()
    ->name('users.plantations.replace');

    // Update only submitted fields of that user's plantation.
    Route::patch('users/{user}/plantations/{plantation}',[UserPlantationsController::class, 'update'])
    ->scopeBindings()
    ->name('users.plantations.update');

    // Harvest productivity reporting
    Route::get(
        'plantations/{plantation}/reports/harvest-productivity',
        HarvestProductivityReportController::class
    )
        ->scopeBindings()
        ->name('plantations.reports.harvest-productivity');

    // Owner-only account management, enforced by UserPolicy.
    Route::apiResource('users', UserController::class)
        ->only(['index', 'show', 'store', 'destroy']);

    Route::put('users/{user}', [UserController::class, 'replace'])
    ->name('users.replace');

    Route::patch('users/{user}', [UserController::class, 'update'])
    ->name('users.update');

    Route::get('disease-classes', [GuidanceController::class, 'diseaseClasses'])
        ->name('disease-classes.index');

    //Observation routes
    Route::get('observation-types', [ObservationController::class, 'types'])
    ->name('observation-types.index');

    // Register the static trash path before the observation resource.
    Route::get('plantations/{plantation}/observations/trash',[ObservationController::class, 'trash'])
    ->name('plantations.observations.trash');

    Route::apiResource('plantations.observations', ObservationController::class)
    ->only(['index', 'show', 'store', 'destroy'])
    ->scoped();

    Route::match(['PUT', 'PATCH'], 'plantations/{plantation}/observations/{observation}', [ObservationController::class, 'update'])
    ->scopeBindings()
    ->name('plantations.observations.update');

    Route::post('plantations/{plantation}/observations/{id}/restore', [ObservationController::class, 'restore'])
    ->name('plantations.observations.restore');

    //Activity routes
    Route::get('activity-types', [ActivityController::class, 'types'])
    ->name('activity-types.index');

    // Register before the activity resource route.
    Route::get(
        'plantations/{plantation}/activities/trash',
        [ActivityController::class, 'trash']
    )->name('plantations.activities.trash');

    Route::apiResource(
        'plantations.activities',
        ActivityController::class
    )
        ->only(['index', 'show', 'store', 'destroy'])
        ->scoped();

    Route::match(
        ['PUT', 'PATCH'],
        'plantations/{plantation}/activities/{activity}',
        [ActivityController::class, 'update']
    )
        ->scopeBindings()
        ->name('plantations.activities.update');

    Route::post(
        'plantations/{plantation}/activities/{id}/restore',
        [ActivityController::class, 'restore']
    )->name('plantations.activities.restore');

    //Harvest routes
    Route::get('plantations/{plantation}/harvests/trash', [HarvestController::class, 'trash'])
    ->name('plantations.harvests.trash');

    Route::apiResource(
        'plantations.harvests',
        HarvestController::class
    )
        ->only(['index', 'show', 'store', 'destroy'])
        ->scoped();

    Route::match(
        ['PUT', 'PATCH'],
        'plantations/{plantation}/harvests/{harvest}',
        [HarvestController::class, 'update']
    )
        ->scopeBindings()
        ->name('plantations.harvests.update');

    Route::post(
        'plantations/{plantation}/harvests/{id}/restore',
        [HarvestController::class, 'restore']
    )->name('plantations.harvests.restore');

    //Guidance routes
        // Register before guidance/{guidance}.
    Route::get(
        'guidance/trash',
        [GuidanceController::class, 'trash']
    )->name('guidance.trash');

    Route::apiResource('guidance', GuidanceController::class)
        ->only(['index', 'show', 'store', 'destroy']);

    Route::match(
        ['PUT', 'PATCH'],
        'guidance/{guidance}',
        [GuidanceController::class, 'update']
    )->name('guidance.update');

    Route::post(
        'guidance/{guidance}/publish',
        [GuidanceController::class, 'publish']
    )->name('guidance.publish');

    Route::post(
        'guidance/{id}/restore',
        [GuidanceController::class, 'restore']
    )->name('guidance.restore');

    Route::get(
    'plantations/{plantation}/advisor',
    [PlantationAdvisorController::class, 'show']
    )->name('plantations.advisor.show');

    Route::apiResource(
    'plantations.classifications',
    ClassificationController::class
    )
        ->only(['index', 'store', 'show'])
        ->scoped();

    Route::get(
        'plantations/{plantation}/classifications/{classification}/image',
        [ClassificationController::class, 'image']
    )
        ->scopeBindings()
        ->name('plantations.classifications.image');

    Route::post(
        'plantations/{plantation}/classifications/{classification}/review',
        [ClassificationController::class, 'review']
    )
        ->scopeBindings()
        ->name('plantations.classifications.review');

    Route::get('dashboard', DashboardController::class)
        ->name('dashboard.show');


    // Planting batch management
    Route::apiResource('plantations.batches', PlantingBatchController::class)
    ->parameters(['batches' => 'batch',])->only(['index', 'store', 'show', 'update', 'destroy',]);

    // Plant population monitoring
    Route::apiResource(
        'plantations.batches.population-records',
        PlantPopulationRecordController::class
    )->parameters([
        'batches' => 'batch',
        'population-records' => 'populationRecord',
    ])->only(['index', 'store', 'show']);

    // Plant replacement tracking
    Route::apiResource(
        'plantations.batches.replacement-records',
        PlantReplacementRecordController::class
    )->parameters([
        'batches' => 'batch',
        'replacement-records' => 'replacementRecord',
    ])->only(['index', 'store', 'show']);
});