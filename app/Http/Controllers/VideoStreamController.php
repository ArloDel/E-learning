<?php

namespace App\Http\Controllers;

use App\Models\Lesson;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

/**
 * The only way to read a video file. Unauthorized requests get 404 (not 403)
 * so the existence of drafts / unfinished videos is not revealed.
 *
 * BinaryFileResponse handles HTTP Range requests (206 Partial Content),
 * which the <video> element needs for seeking.
 */
class VideoStreamController extends Controller
{
    public function __invoke(Request $request, Lesson $lesson): BinaryFileResponse
    {
        $lesson->loadMissing(['course', 'video']);

        abort_unless($request->user()->can('streamVideo', $lesson), 404);

        $video = $lesson->video;
        $disk = Storage::disk($video->disk);

        abort_unless($disk->exists($video->path), 404);

        return response()->file($disk->path($video->path), [
            'Content-Type' => $video->mime_type ?? 'video/mp4',
            'Cache-Control' => 'private, max-age=3600',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
