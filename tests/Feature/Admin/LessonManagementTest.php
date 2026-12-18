<?php

namespace Tests\Feature\Admin;

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonVideo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LessonManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Course $course;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
        $this->course = Course::factory()->create();
    }

    public function test_admin_can_add_lessons_which_are_appended()
    {
        Lesson::factory()->for($this->course)->create();

        $this->actingAs($this->admin)
            ->post(route('admin.lessons.store', $this->course), ['type' => 'material', 'title' => 'Routing', 'summary' => null])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertSame(2, $this->course->lessons()->where('title', 'Routing')->value('position'));
    }

    public function test_admin_chooses_material_or_quiz_when_adding()
    {
        $this->actingAs($this->admin);

        foreach (['material', 'quiz'] as $type) {
            $this->post(route('admin.lessons.store', $this->course), ['type' => $type, 'title' => $type])->assertSessionHasNoErrors();
            $this->assertSame($type, $this->course->lessons()->firstWhere('title', $type)->type->value);
        }

        foreach ([null, 'mixed'] as $type) {
            $this->post(route('admin.lessons.store', $this->course), ['type' => $type, 'title' => 'X'])->assertSessionHasErrors('type');
        }
    }

    public function test_course_page_shows_type_and_question_count()
    {
        Lesson::factory()->for($this->course)->create();
        Lesson::factory()->quiz()->for($this->course)->create()
            ->questions()->create(['body' => 'Q', 'options' => ['A', 'B'], 'correct_option' => 0]);

        $this->actingAs($this->admin)
            ->get(route('admin.courses.show', $this->course))
            ->assertInertia(fn (Assert $page) => $page
                ->where('course.lessons.0.type', 'material')
                ->where('course.lessons.1.type', 'quiz')
                ->where('course.lessons.1.questions_count', 1));
    }

    public function test_type_cannot_change_after_creation()
    {
        $lesson = Lesson::factory()->quiz()->for($this->course)->create();

        $this->actingAs($this->admin)
            ->put(route('admin.lessons.update', $lesson), ['type' => 'material', 'title' => 'Baru'])
            ->assertSessionHasNoErrors();

        $this->assertSame('Baru', $lesson->refresh()->title);
        $this->assertSame(LessonType::Quiz, $lesson->type);
    }

    public function test_lesson_validation()
    {
        $this->actingAs($this->admin)
            ->post(route('admin.lessons.store', $this->course), ['title' => ''])
            ->assertSessionHasErrors('title');

        $this->assertDatabaseCount('lessons', 0);
    }

    public function test_admin_can_open_edit_page_and_update_a_lesson()
    {
        $lesson = Lesson::factory()->for($this->course)->create();

        $this->actingAs($this->admin)
            ->get(route('admin.lessons.edit', $lesson))
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/lessons/edit')
                ->where('lesson.id', $lesson->id)
                ->where('course.id', $this->course->id)
                ->where('lessonCount', 1));

        $this->actingAs($this->admin)
            ->put(route('admin.lessons.update', $lesson), ['title' => 'Judul Baru', 'summary' => 'Ringkas.'])
            ->assertSessionHas('success');

        $this->assertSame('Judul Baru', $lesson->fresh()->title);
    }

    public function test_deleting_a_lesson_closes_the_gap_and_removes_its_video()
    {
        Storage::fake('local');
        [$a, $b, $c] = Lesson::factory()->count(3)->for($this->course)->create();
        $video = LessonVideo::factory()->ready()->for($b)->create();
        Storage::disk('local')->put($video->path, 'x');

        $this->actingAs($this->admin)
            ->delete(route('admin.lessons.destroy', $b))
            ->assertRedirect(route('admin.courses.show', $this->course));

        $this->assertSame([$a->id, $c->id], $this->course->lessons()->pluck('id')->all());
        $this->assertSame([1, 2], $this->course->lessons()->pluck('position')->all());
        Storage::disk('local')->assertMissing($video->path);
    }

    public function test_admin_can_reorder_lessons()
    {
        [$a, $b, $c] = Lesson::factory()->count(3)->for($this->course)->create();

        $this->actingAs($this->admin)
            ->patch(route('admin.lessons.reorder', $this->course), ['ids' => [$c->id, $a->id, $b->id]])
            ->assertSessionHas('success', 'Urutan disimpan.');

        $this->assertSame([$c->id, $a->id, $b->id], $this->course->lessons()->pluck('id')->all());
        $this->assertSame([1, 2, 3], $this->course->lessons()->pluck('position')->all());
    }

    public function test_reorder_rejects_incomplete_or_foreign_ids()
    {
        [$a, $b] = Lesson::factory()->count(2)->for($this->course)->create();
        $foreign = Lesson::factory()->create();

        $this->actingAs($this->admin)
            ->patch(route('admin.lessons.reorder', $this->course), ['ids' => [$b->id]])
            ->assertSessionHasErrors('ids');

        $this->actingAs($this->admin)
            ->patch(route('admin.lessons.reorder', $this->course), ['ids' => [$b->id, $foreign->id]])
            ->assertSessionHasErrors('ids');

        $this->actingAs($this->admin)
            ->patch(route('admin.lessons.reorder', $this->course), ['ids' => [$a->id, $a->id]])
            ->assertSessionHasErrors();

        $this->assertSame([$a->id, $b->id], $this->course->lessons()->pluck('id')->all());
    }

    public function test_lessons_of_a_deleted_course_are_not_reachable()
    {
        $lesson = Lesson::factory()->for($this->course)->create();
        $this->course->delete();

        $this->actingAs($this->admin)->get(route('admin.lessons.edit', $lesson))->assertNotFound();
        $this->actingAs($this->admin)->post(route('admin.lessons.store', $this->course), ['title' => 'x'])->assertNotFound();
    }

    public function test_students_cannot_manage_lessons()
    {
        $student = User::factory()->create();
        $lesson = Lesson::factory()->for($this->course)->create();

        $this->actingAs($student)->post(route('admin.lessons.store', $this->course), ['title' => 'x'])->assertForbidden();
        $this->actingAs($student)->get(route('admin.lessons.edit', $lesson))->assertForbidden();
        $this->actingAs($student)->put(route('admin.lessons.update', $lesson), ['title' => 'x'])->assertForbidden();
        $this->actingAs($student)->patch(route('admin.lessons.reorder', $this->course), ['ids' => [$lesson->id]])->assertForbidden();
        $this->actingAs($student)->delete(route('admin.lessons.destroy', $lesson))->assertForbidden();

        $this->assertModelExists($lesson);
    }
}
