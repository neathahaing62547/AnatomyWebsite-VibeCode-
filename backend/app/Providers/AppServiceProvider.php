<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\ServiceProvider;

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
        RateLimiter::for('auth', fn (Request $request) => Limit::perMinute(30)->by($request->ip()));
        VerifyEmail::createUrlUsing(fn ($user) => URL::temporarySignedRoute(
            'auth.verification.verify', now()->addMinutes(60),
            ['user' => $user->getKey(), 'hash' => sha1($user->getEmailForVerification())]
        ));
    }
}
