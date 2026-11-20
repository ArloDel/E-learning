<?php

return [
    /*
    | Lesson videos. Stored on a private disk and only streamed through
    | an authorized route. Keep upload_max_filesize / post_max_size in
    | php.ini at or above video_max_mb.
    */
    'video_disk' => env('VIDEO_DISK', 'local'),
    'video_max_mb' => (int) env('VIDEO_MAX_MB', 500),
    'video_mimetypes' => ['video/mp4', 'video/webm'],
];
