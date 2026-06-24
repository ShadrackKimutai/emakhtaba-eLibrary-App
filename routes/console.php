<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Nightly cleanup: purge reading pages for resources with no active borrows
Schedule::command('pages:purge-orphaned')->dailyAt('00:05');
