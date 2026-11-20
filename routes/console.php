<?php

use App\Models\LessonVideo;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('videos:expire-stale', function () {
    $count = LessonVideo::expireStale();
    $this->info("{$count} upload macet ditandai failed.");
})->purpose('Mark video uploads stuck in "uploading" for more than 30 minutes as failed');

Schedule::command('videos:expire-stale')->everyFiveMinutes();
