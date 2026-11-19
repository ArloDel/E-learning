<?php

namespace Tests\Feature\Admin;

use App\Enums\CourseStatus;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class CourseManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
    }

    public function test_admin_sees_paginated_course_list_with_lesson_counts()
    {
        $course = Course::factory()->published()->create(['title' => 'Dasar Laravel']);
        Lesson::factory()->count(3)->for($course)->create();
        Course::factory()->count(11)->create();

        $this->actingAs($this->admin)
            ->get('/admin/courses')
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/courses/index')
                ->where('total', 12)
                ->has('courses.data', 10)
                ->where('courses.last_page', 2));
    }

    public function test_admin_can_search_and_filter_courses()
    {
        Course::factory()->published()->create(['title' => 'Dasar Laravel']);
        Course::factory()->create(['title' => 'Laravel Lanjut']);
        Course::factory()->published()->create(['title' => 'React']);

        $this->actingAs($this->admin)
            ->get('/admin/courses?search=laravel&status=published')
            ->assertInertia(fn (Assert $page) => $page
                ->has('courses.data', 1)
                ->where('courses.data.0.title', 'Dasar Laravel')
                ->where('filters.status', 'published'));
    }

    public function test_admin_can_create_a_course()
    {
        $response = $this->actingAs($this->admin)->post('/admin/courses', [
            'title' => 'Dasar Laravel',
            'description' => 'Belajar Laravel dari nol.',
            'status' => 'draft',
        ]);

        $course = Course::firstOrFail();
        $response->assertRedirect(route('admin.courses.show', $course))->assertSessionHas('success');
        $this->assertSame('dasar-laravel', $course->slug);
        $this->assertSame(CourseStatus::Draft, $course->status);
        $this->assertTrue($course->creator->is($this->admin));
    }

    public function test_course_validation()
    {
        $this->actingAs($this->admin)
            ->post('/admin/courses', ['title' => str_repeat('a', 151), 'description' => '', 'status' => 'archived'])
            ->assertSessionHasErrors(['title', 'description', 'status']);

        $this->assertDatabaseCount('courses', 0);
    }

    public function test_admin_can_view_course_with_ordered_lessons()
    {
        $course = Course::factory()->create();
        $lessons = Lesson::factory()->count(2)->for($course)->create();

        $this->actingAs($this->admin)
            ->get(route('admin.courses.show', $course))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/courses/show')
                ->where('course.lessons.0.id', $lessons[0]->id)
                ->where('course.lessons.1.position', 2)
                ->where('course.lessons.0.video', null));
    }

    public function test_admin_can_update_a_course_and_publish_it()
    {
        $course = Course::factory()->create();

        $this->actingAs($this->admin)->put(route('admin.courses.update', $course), [
            'title' => 'Judul Baru',
            'description' => 'Deskripsi baru.',
            'status' => 'published',
        ])->assertRedirect(route('admin.courses.show', $course));

        $course->refresh();
        $this->assertSame('Judul Baru', $course->title);
        $this->assertTrue($course->isPublished());
        $this->assertNotNull($course->published_at);
    }

    public function test_admin_can_toggle_status()
    {
        $course = Course::factory()->create();

        $this->actingAs($this->admin)
            ->patch(route('admin.courses.status', $course), ['status' => 'published'])
            ->assertSessionHas('success', 'Course dipublikasikan.');

        $this->assertTrue($course->fresh()->isPublished());
    }

    public function test_admin_can_delete_a_course()
    {
        $course = Course::factory()->create();

        $this->actingAs($this->admin)
            ->delete(route('admin.courses.destroy', $course))
            ->assertRedirect(route('admin.courses.index'));

        $this->assertSoftDeleted($course);
        $this->actingAs($this->admin)->get(route('admin.courses.show', $course))->assertNotFound();
    }

    public function test_students_cannot_manage_courses()
    {
        $student = User::factory()->create();
        $course = Course::factory()->create();

        $this->actingAs($student)->get('/admin/courses/create')->assertForbidden();
        $this->actingAs($student)->post('/admin/courses', ['title' => 'x', 'description' => 'y', 'status' => 'draft'])->assertForbidden();
        $this->actingAs($student)->put(route('admin.courses.update', $course), [])->assertForbidden();
        $this->actingAs($student)->patch(route('admin.courses.status', $course), ['status' => 'published'])->assertForbidden();
        $this->actingAs($student)->delete(route('admin.courses.destroy', $course))->assertForbidden();

        $this->assertNotSoftDeleted($course);
    }
}
