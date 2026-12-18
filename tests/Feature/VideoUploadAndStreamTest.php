<?php

namespace Tests\Feature;

use App\Enums\VideoStatus;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonVideo;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class VideoUploadAndStreamTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $student;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        $this->admin = User::factory()->admin()->create();
        $this->student = User::factory()->create();
    }

    private function initUpload(Lesson $lesson, array $overrides = []): LessonVideo
    {
        $this->actingAs($this->admin)
            ->postJson(route('admin.videos.init', $lesson), [
                'original_name' => 'intro.mp4',
                'size_bytes' => 1024 * 1024,
                'duration_seconds' => 125,
                ...$overrides,
            ])
            ->assertCreated()
            ->assertJsonPath('status', 'uploading');

        return $lesson->video()->firstOrFail();
    }

    private function readyVideo(bool $published = true): LessonVideo
    {
        $course = $published ? Course::factory()->published()->create() : Course::factory()->create();
        $video = LessonVideo::factory()->ready()->for(Lesson::factory()->for($course))->create();
        Storage::disk('local')->put($video->path, str_repeat('0123456789', 100));

        return $video;
    }

    // --- Upload -----------------------------------------------------------

    public function test_init_registers_an_uploading_video()
    {
        $lesson = Lesson::factory()->create();
        $video = $this->initUpload($lesson);

        $this->assertSame(VideoStatus::Uploading, $video->status);
        $this->assertSame('intro.mp4', $video->original_name);
        $this->assertSame(125, $video->duration_seconds);
        $this->assertTrue($video->uploader->is($this->admin));
    }

    public function test_quiz_lessons_cannot_have_a_video()
    {
        $quiz = Lesson::factory()->quiz()->create();

        $this->actingAs(User::factory()->admin()->create())
            ->postJson(route('admin.videos.init', $quiz), ['original_name' => 'a.mp4', 'size_bytes' => 1000])
            ->assertNotFound();

        $this->assertDatabaseCount('lesson_videos', 0);
    }

    public function test_init_rejects_files_over_the_limit()
    {
        config(['elearning.video_max_mb' => 1]);
        $lesson = Lesson::factory()->create();

        $this->actingAs($this->admin)
            ->postJson(route('admin.videos.init', $lesson), ['original_name' => 'big.mp4', 'size_bytes' => 2 * 1024 * 1024])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('size_bytes');

        $this->assertNull($lesson->video);
    }

    public function test_upload_stores_file_privately_and_marks_ready()
    {
        $video = $this->initUpload(Lesson::factory()->create());

        $this->actingAs($this->admin)
            ->post(route('admin.videos.upload', $video), [
                'video' => UploadedFile::fake()->create('intro.mp4', 2048, 'video/mp4'),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('status', 'ready');

        $video->refresh();
        $this->assertSame(VideoStatus::Ready, $video->status);
        $this->assertStringStartsWith('videos/', $video->path);
        $this->assertSame('video/mp4', $video->mime_type);
        Storage::disk('local')->assertExists($video->path);
    }

    public function test_invalid_file_marks_video_failed()
    {
        $video = $this->initUpload(Lesson::factory()->create());

        $this->actingAs($this->admin)
            ->post(route('admin.videos.upload', $video), [
                'video' => UploadedFile::fake()->create('notes.pdf', 10, 'application/pdf'),
            ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonPath('status', 'failed')
            ->assertJsonPath('message', 'Video harus berformat MP4 atau WebM.');

        $this->assertSame(VideoStatus::Failed, $video->fresh()->status);
    }

    public function test_upload_requires_an_active_uploading_record()
    {
        $video = LessonVideo::factory()->failed()->create();

        $this->actingAs($this->admin)
            ->post(route('admin.videos.upload', $video), [
                'video' => UploadedFile::fake()->create('intro.mp4', 10, 'video/mp4'),
            ], ['Accept' => 'application/json'])
            ->assertStatus(409);
    }

    public function test_replacing_a_video_removes_the_old_file_only_after_success()
    {
        $old = $this->readyVideo();
        $oldPath = $old->path;

        $video = $this->initUpload($old->lesson);
        $this->assertSame($old->id, $video->id);
        Storage::disk('local')->assertExists($oldPath);

        $this->actingAs($this->admin)->post(route('admin.videos.upload', $video), [
            'video' => UploadedFile::fake()->create('new.webm', 100, 'video/webm'),
        ], ['Accept' => 'application/json'])->assertOk();

        $video->refresh();
        $this->assertStringEndsWith('.webm', $video->path);
        Storage::disk('local')->assertMissing($oldPath);
        Storage::disk('local')->assertExists($video->path);
    }

    public function test_cancel_marks_failed()
    {
        $video = $this->initUpload(Lesson::factory()->create());

        $this->actingAs($this->admin)
            ->postJson(route('admin.videos.fail', $video), ['reason' => 'Upload dibatalkan.'])
            ->assertOk();

        $video->refresh();
        $this->assertSame(VideoStatus::Failed, $video->status);
        $this->assertSame('Upload dibatalkan.', $video->error_message);
    }

    public function test_stale_uploads_are_expired_by_command()
    {
        $video = LessonVideo::factory()->create();
        LessonVideo::whereKey($video->id)->update(['updated_at' => now()->subHour()]);

        $this->artisan('videos:expire-stale')->assertSuccessful();

        $this->assertSame(VideoStatus::Failed, $video->fresh()->status);
    }

    public function test_admin_can_delete_a_video()
    {
        $video = $this->readyVideo();

        $this->actingAs($this->admin)
            ->delete(route('admin.videos.destroy', $video->lesson))
            ->assertSessionHas('success');

        Storage::disk('local')->assertMissing($video->path);
        $this->assertModelMissing($video);
    }

    public function test_students_cannot_upload()
    {
        $lesson = Lesson::factory()->create();
        $video = LessonVideo::factory()->for($lesson)->create();

        $this->actingAs($this->student)->postJson(route('admin.videos.init', $lesson), [])->assertForbidden();
        $this->actingAs($this->student)->post(route('admin.videos.upload', $video))->assertForbidden();
        $this->actingAs($this->student)->postJson(route('admin.videos.fail', $video))->assertForbidden();
        $this->actingAs($this->student)->delete(route('admin.videos.destroy', $lesson))->assertForbidden();
    }

    // --- Streaming ----------------------------------------------------------

    public function test_student_can_stream_a_ready_video_of_a_published_course_with_range()
    {
        $video = $this->readyVideo();

        $this->actingAs($this->student)
            ->get(route('lessons.video', $video->lesson))
            ->assertOk()
            ->assertHeader('Accept-Ranges', 'bytes')
            ->assertHeader('Content-Type', 'video/mp4');

        $this->actingAs($this->student)
            ->get(route('lessons.video', $video->lesson), ['Range' => 'bytes=0-99'])
            ->assertStatus(206)
            ->assertHeader('Content-Range', 'bytes 0-99/1000');
    }

    public function test_student_gets_404_for_draft_course_videos()
    {
        $video = $this->readyVideo(published: false);

        $this->actingAs($this->student)->get(route('lessons.video', $video->lesson))->assertNotFound();
        $this->actingAs($this->admin)->get(route('lessons.video', $video->lesson))->assertOk();
    }

    public function test_videos_that_are_not_ready_are_not_streamed()
    {
        $course = Course::factory()->published()->create();
        $uploading = LessonVideo::factory()->for(Lesson::factory()->for($course))->create();
        $failed = LessonVideo::factory()->failed()->for(Lesson::factory()->for($course))->create();
        $noVideo = Lesson::factory()->for($course)->create();

        foreach ([$uploading->lesson, $failed->lesson, $noVideo] as $lesson) {
            $this->actingAs($this->admin)->get(route('lessons.video', $lesson))->assertNotFound();
            $this->actingAs($this->student)->get(route('lessons.video', $lesson))->assertNotFound();
        }
    }

    public function test_videos_of_deleted_courses_are_not_streamed()
    {
        $video = $this->readyVideo();
        $video->lesson->course->delete();

        $this->actingAs($this->admin)->get(route('lessons.video', $video->lesson))->assertNotFound();
    }

    public function test_guests_cannot_stream()
    {
        $video = $this->readyVideo();

        $this->get(route('lessons.video', $video->lesson))->assertRedirect(route('login'));
    }
}
