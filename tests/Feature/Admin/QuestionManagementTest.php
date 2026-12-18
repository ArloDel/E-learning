<?php

namespace Tests\Feature\Admin;

use App\Models\Lesson;
use App\Models\Question;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class QuestionManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private Lesson $lesson;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->admin()->create();
        $this->lesson = Lesson::factory()->quiz()->create();
    }

    private function payload(array $overrides = []): array
    {
        return ['body' => 'Apa itu route?', 'options' => ['URL', 'Model', 'View'], 'correct_option' => 0, ...$overrides];
    }

    public function test_admin_can_add_a_question_and_see_it_on_the_lesson_page()
    {
        $this->actingAs($this->admin)
            ->post(route('admin.questions.store', $this->lesson), $this->payload())
            ->assertSessionHas('success');

        $this->actingAs($this->admin)
            ->get(route('admin.lessons.edit', $this->lesson))
            ->assertInertia(fn (Assert $page) => $page
                ->where('lesson.type', 'quiz')
                ->where('maxOptions', 5)
                ->where('questions.0.body', 'Apa itu route?')
                ->where('questions.0.options', ['URL', 'Model', 'View'])
                ->where('questions.0.correct_option', 0));
    }

    public function test_material_lessons_cannot_have_questions()
    {
        $material = Lesson::factory()->create();

        $this->actingAs($this->admin)
            ->post(route('admin.questions.store', $material), $this->payload())
            ->assertNotFound();

        $this->assertSame(0, Question::count());
    }

    public function test_five_options_allowed_six_rejected()
    {
        $five = ['A', 'B', 'C', 'D', 'E'];

        $this->actingAs($this->admin)
            ->post(route('admin.questions.store', $this->lesson), $this->payload(['options' => $five, 'correct_option' => 4]))
            ->assertSessionHasNoErrors();

        $this->actingAs($this->admin)
            ->post(route('admin.questions.store', $this->lesson), $this->payload(['options' => [...$five, 'F']]))
            ->assertSessionHasErrors('options');

        $this->assertSame(1, Question::count());
    }

    public function test_invalid_questions_are_rejected()
    {
        $cases = [
            ['options' => ['Satu']],                       // < 2 options
            ['options' => ['A', '']],                      // empty option
            ['options' => ['Sama', 'sama']],               // duplicate
            ['correct_option' => 3],                       // index out of range (3 options)
            ['body' => ''],                                // no question
        ];

        foreach ($cases as $case) {
            $this->actingAs($this->admin)
                ->post(route('admin.questions.store', $this->lesson), $this->payload($case))
                ->assertSessionHasErrors();
        }

        $this->assertSame(0, Question::count());
    }

    public function test_admin_can_update_and_delete_a_question()
    {
        $question = $this->lesson->questions()->create($this->payload());

        $this->actingAs($this->admin)
            ->put(route('admin.questions.update', $question), $this->payload(['options' => ['X', 'Y'], 'correct_option' => 1]))
            ->assertSessionHasNoErrors();

        $question->refresh();
        $this->assertSame(['X', 'Y'], $question->options);
        $this->assertSame(1, $question->correct_option);

        $this->actingAs($this->admin)->delete(route('admin.questions.destroy', $question));
        $this->assertModelMissing($question);
    }

    public function test_questions_are_removed_with_their_lesson()
    {
        $question = $this->lesson->questions()->create($this->payload());
        $this->lesson->delete();

        $this->assertModelMissing($question);
    }

    public function test_students_cannot_manage_questions()
    {
        $student = User::factory()->create();
        $question = $this->lesson->questions()->create($this->payload());

        $this->actingAs($student)->post(route('admin.questions.store', $this->lesson), $this->payload())->assertForbidden();
        $this->actingAs($student)->put(route('admin.questions.update', $question), $this->payload())->assertForbidden();
        $this->actingAs($student)->delete(route('admin.questions.destroy', $question))->assertForbidden();
    }
}
