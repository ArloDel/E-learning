<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\QuestionRequest;
use App\Models\Lesson;
use App\Models\Question;
use Illuminate\Http\RedirectResponse;

/**
 * Multiple-choice questions per lesson (2–5 options, one correct). Managed on the lesson edit page.
 */
class QuestionController extends Controller
{
    public function store(QuestionRequest $request, Lesson $lesson): RedirectResponse
    {
        abort_if($lesson->course === null, 404);
        $lesson->questions()->create($request->validated());

        return back()->with('success', 'Soal ditambahkan.');
    }

    public function update(QuestionRequest $request, Question $question): RedirectResponse
    {
        $question->update($request->validated());

        return back()->with('success', 'Soal disimpan.');
    }

    public function destroy(Question $question): RedirectResponse
    {
        $question->delete();

        return back()->with('success', 'Soal dihapus.');
    }
}
