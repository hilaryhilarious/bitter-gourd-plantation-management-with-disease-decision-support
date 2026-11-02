<?php

namespace App\Providers;

use App\Models\Plantation;
use App\Policies\V1\PlantationPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use App\Models\User;
use App\Policies\V1\UserPolicy;
use App\Models\Observation;
use App\Policies\V1\ObservationPolicy;
use App\Models\Activity;
use App\Policies\V1\ActivityPolicy;
use App\Models\Harvest;
use App\Policies\V1\HarvestPolicy;
use App\Models\Guidance;
use App\Policies\V1\GuidancePolicy;
use App\Models\Classification;
use App\Policies\V1\ClassificationPolicy;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(
            Plantation::class,
            PlantationPolicy::class
        );

        Gate::policy(User::class, UserPolicy::class);
        Gate::policy(Observation::class, ObservationPolicy::class);
        Gate::policy(Activity::class, ActivityPolicy::class);
        Gate::policy(Harvest::class, HarvestPolicy::class);
        Gate::policy(Guidance::class, GuidancePolicy::class);
        Gate::policy(Classification::class, ClassificationPolicy::class);
    }  
}