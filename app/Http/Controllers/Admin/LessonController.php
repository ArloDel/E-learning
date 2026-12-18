<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\LessonRequest;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonVideo;
use App\Models\Question;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LessonController extends Controller
{
    public function store(LessonRequest $request, Course $course): RedirectResponse
    {
        $course->lessons()->create($request->validated());

        return back()->with('success', 'Lesson ditambahkan.');
    }

    public function edit(Lesson $lesson): Response
    {
        $course = $this->courseOf($lesson);
        LessonVideo::expireStale();
        $lesson->load('video');

        return Inertia::render('admin/lessons/edit', [
            'course' => $course->only(['id', 'title']),
            'lesson' => [
                'id' => $lesson->id,
                'type' => $lesson->type,
                'title' => $lesson->title,
                'summary' => $lesson->summary,
                'position' => $lesson->position,
                'video' => $lesson->video?->only(['id', 'status', 'original_name', 'size_bytes', 'duration_seconds', 'error_message']),
            ],
            'lessonCount' => $course->lessons()->count(),
            'questions' => $lesson->questions()->get(['id', 'body', 'options', 'correct_option']),
            'maxOptions' => Question::MAX_OPTIONS,
            'upload' => [
                'maxMb' => config('elearning.video_max_mb'),
                'mimetypes' => config('elearning.video_mimetypes'),
            ],
        ]);
    }

    public function update(LessonRequest $request, Lesson $lesson): RedirectResponse
    {
        $this->courseOf($lesson);
        $lesson->update($request->validated());

        return back()->with('success', 'Lesson disimpan.');
    }

    public function destroy(Lesson $lesson): RedirectResponse
    {
        $course = $this->courseOf($lesson);
        $lesson->delete();

        return to_route('admin.courses.show', $course)->with('success', "Lesson \"{$lesson->title}\" dihapus.");
    }

    /**
     * Save a new order. The payload must contain every lesson of the course exactly once.
     */
    public function reorder(Request $request, Course $course): RedirectResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer', 'distinct'],
        ]);

        $ids = array_map('intval', $data['ids']);
        $current = $course->lessons()->pluck('id')->all();

        $sortedIds = $ids;
        sort($sortedIds);
        sort($current);

        if ($sortedIds !== $current) {
            throw ValidationException::withMessages(['ids' => 'Daftar lesson sudah berubah. Muat ulang halaman lalu coba lagi.']);
        }

        Lesson::resequence($course->id, $ids);

        return back()->with('success', 'Urutan disimpan.');
    }

    /**
     * Lessons of a soft-deleted course are treated as gone.
     */
    private function courseOf(Lesson $lesson): Course
    {
        return $lesson->course ?? abort(404);
    }
}
