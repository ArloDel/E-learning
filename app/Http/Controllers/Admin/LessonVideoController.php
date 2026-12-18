<?php

namespace App\Http\Controllers\Admin;

use App\Enums\VideoStatus;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\LessonVideo;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Throwable;

/**
 * Two-step upload so the status is always visible:
 *  1. init()   -> row is "uploading" before any bytes are sent
 *  2. upload() -> file stored, row becomes "ready" (or "failed")
 *  fail()      -> browser cancelled / gave up
 *
 * When replacing a video, the old file stays on disk until the new one is ready.
 */
class LessonVideoController extends Controller
{
    public function init(Request $request, Lesson $lesson): JsonResponse
    {
        abort_if($lesson->course === null || $lesson->isQuiz(), 404);

        $maxBytes = config('elearning.video_max_mb') * 1024 * 1024;

        $data = $request->validate([
            'original_name' => ['required', 'string', 'max:255'],
            'size_bytes' => ['required', 'integer', 'min:1', "max:{$maxBytes}"],
            'duration_seconds' => ['nullable', 'integer', 'min:0'],
        ], [
            'size_bytes.max' => 'Ukuran video maksimal '.config('elearning.video_max_mb').' MB.',
        ]);

        $video = $lesson->video ?? new LessonVideo(['disk' => config('elearning.video_disk')]);
        $video->fill([
            ...$data,
            'status' => VideoStatus::Uploading,
            'error_message' => null,
        ]);
        $video->lesson()->associate($lesson);
        $video->uploader()->associate($request->user());
        $video->save();

        return response()->json(['id' => $video->id, 'status' => $video->status], 201);
    }

    public function upload(Request $request, LessonVideo $video): JsonResponse
    {
        if ($video->status !== VideoStatus::Uploading) {
            return response()->json(['message' => 'Upload ini sudah tidak aktif. Mulai ulang upload.'], 409);
        }

        $validator = Validator::make($request->all(), [
            'video' => [
                'required',
                'file',
                'mimetypes:'.implode(',', config('elearning.video_mimetypes')),
                'max:'.(config('elearning.video_max_mb') * 1024),
            ],
        ], [
            'video.mimetypes' => 'Video harus berformat MP4 atau WebM.',
            'video.max' => 'Ukuran video maksimal '.config('elearning.video_max_mb').' MB.',
            'video.uploaded' => 'File gagal diterima server. Periksa batas upload di php.ini.',
        ]);

        if ($validator->fails()) {
            $message = $validator->errors()->first('video');
            $video->markFailed($message);

            return response()->json(['status' => VideoStatus::Failed, 'message' => $message], 422);
        }

        $file = $request->file('video');
        $oldPath = $video->path;

        try {
            $extension = $file->getMimeType() === 'video/webm' ? 'webm' : 'mp4';
            $path = $file->storeAs('videos', Str::uuid().'.'.$extension, $video->disk);

            if ($path === false) {
                throw new \RuntimeException('Gagal menyimpan file.');
            }
        } catch (Throwable $e) {
            Log::error('Video upload failed', ['video_id' => $video->id, 'error' => $e->getMessage()]);
            $video->markFailed('Video gagal disimpan di server.');

            return response()->json(['status' => VideoStatus::Failed, 'message' => 'Video gagal disimpan di server.'], 500);
        }

        $video->update([
            'status' => VideoStatus::Ready,
            'path' => $path,
            'mime_type' => $file->getMimeType(),
            'size_bytes' => $file->getSize(),
            'error_message' => null,
        ]);

        if ($oldPath && $oldPath !== $path) {
            $video->deleteFile($oldPath);
        }

        return response()->json(['status' => VideoStatus::Ready]);
    }

    public function fail(Request $request, LessonVideo $video): JsonResponse
    {
        if ($video->status === VideoStatus::Uploading) {
            $video->markFailed($request->string('reason')->limit(200)->value() ?: 'Upload dibatalkan.');
        }

        return response()->json(['status' => $video->status]);
    }

    public function destroy(Lesson $lesson): RedirectResponse
    {
        $lesson->video?->delete();

        return back()->with('success', 'Video dihapus.');
    }
}
