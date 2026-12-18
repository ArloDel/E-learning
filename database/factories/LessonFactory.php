<?php

namespace Database\Factories;

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lesson>
 *
 * Position is left empty so the model assigns the next slot in the course.
 */
class LessonFactory extends Factory
{
    public function definition(): array
    {
        return [
            'course_id' => Course::factory(),
            'title' => rtrim(fake()->sentence(3), '.'),
            'summary' => fake()->optional()->sentence(12),
        ];
    }

    public function quiz(): static
    {
        return $this->state(['type' => LessonType::Quiz]);
    }
}
