<?php

namespace Database\Factories;

use App\Enums\VideoStatus;
use App\Models\Lesson;
use App\Models\LessonVideo;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<LessonVideo>
 */
class LessonVideoFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lesson_id' => Lesson::factory(),
            'status' => VideoStatus::Uploading,
            'disk' => 'local',
            'path' => null,
            'original_name' => fake()->slug(2).'.mp4',
            'mime_type' => null,
            'size_bytes' => null,
            'duration_seconds' => null,
            'error_message' => null,
        ];
    }

    public function ready(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => VideoStatus::Ready,
            'path' => 'videos/'.Str::uuid().'.mp4',
            'mime_type' => 'video/mp4',
            'size_bytes' => fake()->numberBetween(1_000_000, 50_000_000),
            'duration_seconds' => fake()->numberBetween(60, 900),
        ]);
    }

    public function failed(string $message = 'Upload gagal.'): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => VideoStatus::Failed,
            'error_message' => $message,
        ]);
    }
}
