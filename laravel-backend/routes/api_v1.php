<?php

use App\Http\Controllers\Api\V1\PlantationController;
use Illuminate\Support\Facades\Route;

Route::apiResource(
    'plantations',
    PlantationController::class
)->only(['index']);