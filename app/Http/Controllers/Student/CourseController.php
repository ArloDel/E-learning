<?php

namespace App\Http\Controllers\Student;

use App\Enums\LessonType;
use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Student-facing pages. Only published courses are visible; drafts answer 404
 * so their existence is not revealed. Admins may open drafts to preview.
 * Video file details (name, error, path) are never sent here.
 */
class CourseController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->limit(150, '')->value();

        $courses = Course::published()
            ->withCount('lessons')
            ->when($search, fn ($q) => $q->where('title', 'like', "%{$search}%"))
            ->latest('published_at')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (Course $course) => [
                'slug' => $course->slug,
                'title' => $course->title,
                'description' => $course->description,
                'lessons_count' => $course->lessons_count,
            ]);

        return Inertia::render('student/courses/index', [
            'courses' => $courses,
            'filters' => ['search' => $search],
            'total' => Course::published()->count(),
        ]);
    }

    public function show(Request $request, Course $course): Response
    {
        $this->ensureVisible($request, $course);
        $lessons = $this->lessonList($course);

        return Inertia::render('student/courses/show', [
            'course' => [
                'slug' => $course->slug,
                'title' => $course->title,
                'description' => $course->description,
                'is_published' => $course->isPublished(),
            ],
            'lessons' => $lessons,
            'totalSeconds' => $lessons->sum('duration_seconds'),
            'firstPlayable' => $lessons->firstWhere('has_video', true)['id'] ?? $lessons->first()['id'] ?? null,
        ]);
    }

    public function lesson(Request $request, Course $course, Lesson $lesson): Response
    {
        $this->ensureVisible($request, $course);
        $lessons = $this->lessonList($course);
        $index = $lessons->search(fn ($l) => $l['id'] === $lesson->id);

        return Inertia::render('student/lessons/show', [
            'course' => [
                'slug' => $course->slug,
                'title' => $course->title,
                'is_published' => $course->isPublished(),
            ],
            'lesson' => [
                ...$lessons[$index],
                'summary' => $lesson->summary,
            ],
            'lessons' => $lessons,
            'previous' => $lessons[$index - 1] ?? null,
            'next' => $lessons[$index + 1] ?? null,
            // Without correct_option: the answer key stays on the server.
            'questions' => $lesson->questions()->get(['id', 'body', 'options']),
        ]);
    }

    private function ensureVisible(Request $request, Course $course): void
    {
        abort_unless($course->isPublished() || $request->user()->isAdmin(), 404);
    }

    /**
     * @return Collection<int, array{id: int, type: LessonType, title: string, position: int, questions_count: int, has_video: bool, duration_seconds: int|null}>
     */
    private function lessonList(Course $course): Collection
    {
        return $course->lessons()->with('video')->withCount('questions')->get()->map(fn (Lesson $lesson) => [
            'id' => $lesson->id,
            'type' => $lesson->type,
            'title' => $lesson->title,
            'position' => $lesson->position,
            'questions_count' => $lesson->questions_count,
            'has_video' => (bool) $lesson->video?->isReady(),
            'duration_seconds' => $lesson->video?->isReady() ? $lesson->video->duration_seconds : null,
        ])->values();
    }
}
