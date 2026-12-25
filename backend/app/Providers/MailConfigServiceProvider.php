<?php

namespace App\Providers;

use App\Services\MailSettingsService;
use Illuminate\Support\ServiceProvider;

class MailConfigServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(MailSettingsService::class);
    }

    public function boot(): void
    {
        $this->app->make(MailSettingsService::class)->apply();
    }
}
