<?php

namespace Tests\Feature\Student;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\Question;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class LessonQuizTest extends TestCase
{
    use RefreshDatabase;

    private function question(bool $published = true): Question
    {
        $course = $published ? Course::factory()->published()->create() : Course::factory()->create();

        return Lesson::factory()->quiz()->for($course)->create()->questions()->create([
            'body' => 'Apa itu route?',
            'options' => ['Model', 'URL', 'View'],
            'correct_option' => 1,
        ]);
    }

    public function test_lesson_page_lists_questions_without_the_answer_key()
    {
        $question = $this->question();
        $lesson = $question->lesson;

        $this->actingAs(User::factory()->create())
            ->get(route('courses.lessons.show', [$lesson->course->slug, $lesson->id]))
            ->assertInertia(fn (Assert $page) => $page
                ->where('lesson.type', 'quiz')
                ->where('lesson.questions_count', 1)
                ->has('questions', 1)
                ->where('questions.0.body', 'Apa itu route?')
                ->where('questions.0.options', ['Model', 'URL', 'View'])
                ->missing('questions.0.correct_option'));
    }

    public function test_student_is_told_whether_the_answer_is_correct()
    {
        $question = $this->question();
        $this->actingAs(User::factory()->create());

        $this->postJson(route('questions.check', $question), ['option' => 1])->assertOk()->assertExactJson(['correct' => true]);
        $this->postJson(route('questions.check', $question), ['option' => 0])->assertOk()->assertExactJson(['correct' => false]);
    }

    public function test_option_must_exist()
    {
        $question = $this->question();
        $this->actingAs(User::factory()->create());

        foreach ([[], ['option' => -1], ['option' => 3], ['option' => 'x']] as $payload) {
            $this->postJson(route('questions.check', $question), $payload)->assertJsonValidationErrors('option');
        }
    }

    public function test_questions_of_hidden_courses_are_404_for_students()
    {
        $draft = $this->question(published: false);
        $deleted = $this->question();
        $deleted->lesson->course->delete();

        $this->actingAs(User::factory()->create());
        $this->postJson(route('questions.check', $draft), ['option' => 1])->assertNotFound();
        $this->postJson(route('questions.check', $deleted), ['option' => 1])->assertNotFound();

        $this->actingAs(User::factory()->admin()->create());
        $this->postJson(route('questions.check', $draft), ['option' => 1])->assertOk();
    }

    public function test_guests_cannot_check_answers()
    {
        $this->postJson(route('questions.check', $this->question()), ['option' => 1])->assertUnauthorized();
    }
}
