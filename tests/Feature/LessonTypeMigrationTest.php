<?php

namespace Tests\Feature;

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LessonTypeMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_questions_of_mixed_lessons_move_to_a_quiz_lesson_right_after()
    {
        $course = Course::factory()->create();
        [$first, $mixed, $last] = Lesson::factory()->count(3)->for($course)->create()->all();
        $question = $mixed->questions()->create(['body' => 'Apa itu route?', 'options' => ['URL', 'Model'], 'correct_option' => 0]);

        $migration = require database_path('migrations/2026_12_18_000001_add_type_to_lessons_table.php');
        $migration->down();
        $migration->up();

        $quiz = $question->fresh()->lesson;
        $this->assertSame(LessonType::Quiz, $quiz->type);
        $this->assertSame("Soal: {$mixed->title}", $quiz->title);
        $this->assertSame(LessonType::Material, $mixed->fresh()->type);
        $this->assertSame(
            [$first->id => 1, $mixed->id => 2, $quiz->id => 3, $last->id => 4],
            $course->lessons()->pluck('position', 'id')->all(),
        );
    }
}
