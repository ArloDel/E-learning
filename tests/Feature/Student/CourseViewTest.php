<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonVideo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CourseViewTest extends TestCase
{
    use RefreshDatabase;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        $this->student = User::factory()->create();
    }

    public function test_catalog_lists_only_published_courses()
    {
        $published = Course::factory()->published()->create(['title' => 'Dasar Laravel']);
        Lesson::factory()->count(2)->for($published)->create();
        Course::factory()->create(['title' => 'Draft Rahasia']);
        Course::factory()->published()->create()->delete();

        $this->actingAs($this->student)
            ->get('/courses')
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/courses/index')
                ->where('total', 1)
                ->has('courses.data', 1)
                ->where('courses.data.0.title', 'Dasar Laravel')
                ->where('courses.data.0.lessons_count', 2)
                ->missing('courses.data.0.id'));
    }

    public function test_catalog_search()
    {
        Course::factory()->published()->create(['title' => 'Dasar Laravel']);
        Course::factory()->published()->create(['title' => 'React']);

        $this->actingAs($this->student)
            ->get('/courses?search=react')
            ->assertInertia(fn (Assert $page) => $page->has('courses.data', 1)->where('courses.data.0.title', 'React'));
    }

    public function test_course_detail_shows_ordered_lessons_and_hides_unready_videos()
    {
        $course = Course::factory()->published()->create();
        [$a, $b, $c] = Lesson::factory()->count(3)->for($course)->create();
        LessonVideo::factory()->ready()->for($a)->create(['duration_seconds' => 300]);
        LessonVideo::factory()->failed('Server error detail')->for($b)->create();
        Lesson::resequence($course->id, [$c->id, $a->id, $b->id]);

        $this->actingAs($this->student)
            ->get(route('courses.show', $course->slug))
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/courses/show')
                ->where('lessons.0.id', $c->id)
                ->where('lessons.1.has_video', true)
                ->where('lessons.1.duration_seconds', 300)
                ->where('lessons.2.has_video', false)
                ->missing('lessons.2.video')
                ->where('totalSeconds', 300)
                ->where('firstPlayable', $a->id))
            ->assertDontSee('Server error detail');
    }

    public function test_lesson_page_has_previous_and_next()
    {
        $course = Course::factory()->published()->create();
        [$a, $b, $c] = Lesson::factory()->count(3)->for($course)->create();

        $this->actingAs($this->student)
            ->get(route('courses.lessons.show', [$course->slug, $b->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->component('student/lessons/show')
                ->where('lesson.id', $b->id)
                ->where('previous.id', $a->id)
                ->where('next.id', $c->id)
                ->has('lessons', 3));
    }

    public function test_draft_courses_are_404_for_students_but_previewable_by_admins()
    {
        $course = Course::factory()->create();
        $lesson = Lesson::factory()->for($course)->create();

        $this->actingAs($this->student)->get(route('courses.show', $course->slug))->assertNotFound();
        $this->actingAs($this->student)->get(route('courses.lessons.show', [$course->slug, $lesson->id]))->assertNotFound();

        $this->actingAs(User::factory()->admin()->create())
            ->get(route('courses.show', $course->slug))
            ->assertInertia(fn (Assert $page) => $page->where('course.is_published', false));
    }

    public function test_lesson_must_belong_to_the_course_in_the_url()
    {
        $course = Course::factory()->published()->create();
        $other = Lesson::factory()->for(Course::factory()->published())->create();

        $this->actingAs($this->student)
            ->get(route('courses.lessons.show', [$course->slug, $other->id]))
            ->assertNotFound();
    }

    public function test_deleted_courses_are_404()
    {
        $course = Course::factory()->published()->create();
        $course->delete();

        $this->actingAs($this->student)->get(route('courses.show', $course->slug))->assertNotFound();
    }
}
