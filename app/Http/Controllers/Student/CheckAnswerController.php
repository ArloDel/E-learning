<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Models\Question;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Tells whether a chosen option is right. Nothing is stored, and the correct
 * option itself is never returned.
 */
class CheckAnswerController extends Controller
{
    public function __invoke(Request $request, Question $question): JsonResponse
    {
        abort_unless($request->user()->can('view', $question->lesson), 404);

        $data = $request->validate([
            'option' => ['required', 'integer', 'min:0', 'max:'.(count($question->options) - 1)],
        ]);

        return response()->json(['correct' => (int) $data['option'] === $question->correct_option]);
    }
}
