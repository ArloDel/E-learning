<?php

namespace Tests\Feature;

use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Enums\VideoStatus;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonVideo;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class DataModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeder_creates_demo_accounts_and_courses()
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class); // idempotent

        $this->assertSame(Role::Admin, User::where('email', 'admin@demo.test')->first()->role);
        $this->assertSame(Role::Student, User::where('email', 'student@demo.test')->first()->role);
        $this->assertSame(2, Course::count());
        $this->assertSame(1, Course::published()->count());
        $this->assertSame([1, 2, 3, 4], Course::published()->first()->lessons->pluck('position')->all());
    }

    public function test_course_gets_unique_slug_and_publish_timestamp()
    {
        $a = Course::factory()->create(['title' => 'Dasar Laravel']);
        $b = Course::factory()->create(['title' => 'Dasar Laravel']);

        $this->assertSame('dasar-laravel', $a->slug);
        $this->assertSame('dasar-laravel-2', $b->slug);
        $this->assertNull($a->published_at);

        $a->update(['status' => CourseStatus::Published]);
        $this->assertNotNull($a->fresh()->published_at);

        $a->update(['status' => CourseStatus::Draft]);
        $this->assertNull($a->fresh()->published_at);
    }

    public function test_lessons_are_appended_and_resequenced()
    {
        $course = Course::factory()->create();
        [$l1, $l2, $l3] = Lesson::factory()->count(3)->for($course)->create();

        $this->assertSame([1, 2, 3], [$l1->position, $l2->position, $l3->position]);

        Lesson::resequence($course->id, [$l3->id, $l1->id, $l2->id]);
        $this->assertSame([$l3->id, $l1->id, $l2->id], $course->lessons()->pluck('id')->all());

        $l3->fresh()->delete();
        $this->assertSame([1, 2], $course->lessons()->pluck('position')->all());
    }

    public function test_deleting_a_lesson_removes_its_video_file()
    {
        Storage::fake('local');
        $video = LessonVideo::factory()->ready()->create();
        Storage::disk('local')->put($video->path, 'fake');

        $video->lesson->delete();

        Storage::disk('local')->assertMissing($video->path);
        $this->assertDatabaseMissing('lesson_videos', ['id' => $video->id]);
    }

    public function test_force_deleting_a_course_removes_lessons_and_files()
    {
        Storage::fake('local');
        $video = LessonVideo::factory()->ready()->create();
        Storage::disk('local')->put($video->path, 'fake');
        $course = $video->lesson->course;

        $course->delete();
        Storage::disk('local')->assertExists($video->path);

        $course->forceDelete();
        Storage::disk('local')->assertMissing($video->path);
        $this->assertDatabaseCount('lessons', 0);
    }

    public function test_stale_uploads_are_detected_and_paths_are_hidden()
    {
        $stale = LessonVideo::factory()->create();
        LessonVideo::where('id', $stale->id)->update(['updated_at' => now()->subMinutes(31)]);
        LessonVideo::factory()->create();

        $this->assertSame([$stale->id], LessonVideo::stale()->pluck('id')->all());

        $ready = LessonVideo::factory()->ready()->create();
        $this->assertSame(VideoStatus::Ready, $ready->status);
        $this->assertArrayNotHasKey('path', $ready->toArray());
    }
}
