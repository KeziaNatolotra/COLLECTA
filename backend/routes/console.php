<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('obligations:notify-overdue')
    ->dailyAt('08:00')
    ->withoutOverlapping();

Schedule::command('cash:reject-untransferred')
    ->everyMinute()
    ->timezone('Indian/Antananarivo')
    ->withoutOverlapping(5);
