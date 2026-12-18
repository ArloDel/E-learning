<?php

namespace App\Http\Controllers\Admin;

use App\Enums\CourseStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\CourseRequest;
use App\Models\Course;
use App\Models\LessonVideo;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CourseController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:150'],
            'status' => ['nullable', Rule::enum(CourseStatus::class)],
        ]);

        $courses = Course::query()
            ->withCount('lessons')
            ->when($filters['search'] ?? null, fn ($q, $search) => $q->where('title', 'like', "%{$search}%"))
            ->when($filters['status'] ?? null, fn ($q, $status) => $q->where('status', $status))
            ->latest('updated_at')
            ->paginate(10)
            ->withQueryString()
            ->through(fn (Course $course) => [
                'id' => $course->id,
                'title' => $course->title,
                'status' => $course->status,
                'lessons_count' => $course->lessons_count,
                'updated_at' => $course->updated_at,
            ]);

        return Inertia::render('admin/courses/index', [
            'courses' => $courses,
            'filters' => [
                'search' => $filters['search'] ?? '',
                'status' => $filters['status'] ?? '',
            ],
            'total' => Course::count(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/courses/form', ['course' => null]);
    }

    public function store(CourseRequest $request): RedirectResponse
    {
        $course = new Course($request->validated());
        $course->creator()->associate($request->user())->save();

        return to_route('admin.courses.show', $course)->with('success', 'Course dibuat.');
    }

    public function show(Course $course): Response
    {
        LessonVideo::expireStale();
        $course->load(['lessons' => fn ($q) => $q->with('video')->withCount('questions')]);

        return Inertia::render('admin/courses/show', [
            'course' => [
                'id' => $course->id,
                'title' => $course->title,
                'slug' => $course->slug,
                'description' => $course->description,
                'status' => $course->status,
                'published_at' => $course->published_at,
                'lessons' => $course->lessons->map(fn ($lesson) => [
                    'id' => $lesson->id,
                    'type' => $lesson->type,
                    'title' => $lesson->title,
                    'summary' => $lesson->summary,
                    'position' => $lesson->position,
                    'questions_count' => $lesson->questions_count,
                    'video' => $lesson->video?->only(['id', 'status', 'original_name', 'duration_seconds', 'error_message']),
                ]),
            ],
        ]);
    }

    public function edit(Course $course): Response
    {
        return Inertia::render('admin/courses/form', [
            'course' => $course->only(['id', 'title', 'description', 'status']),
        ]);
    }

    public function update(CourseRequest $request, Course $course): RedirectResponse
    {
        $course->update($request->validated());

        return to_route('admin.courses.show', $course)->with('success', 'Course disimpan.');
    }

    public function updateStatus(Request $request, Course $course): RedirectResponse
    {
        $data = $request->validate(['status' => ['required', Rule::enum(CourseStatus::class)]]);

        $course->update($data);

        return back()->with('success', $course->isPublished() ? 'Course dipublikasikan.' : 'Course dijadikan draft.');
    }

    public function destroy(Course $course): RedirectResponse
    {
        $course->delete();

        return to_route('admin.courses.index')->with('success', "Course \"{$course->title}\" dihapus.");
    }
}
