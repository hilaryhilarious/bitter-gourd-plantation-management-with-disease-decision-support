<?php

namespace App\Providers;

use App\Models\Plantation;
use App\Policies\V1\PlantationPolicy;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use App\Models\User;
use App\Policies\V1\UserPolicy;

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
    }  
}