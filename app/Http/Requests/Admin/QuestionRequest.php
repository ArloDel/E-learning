<?php

namespace App\Http\Requests\Admin;

use App\Models\Question;
use Illuminate\Foundation\Http\FormRequest;

class QuestionRequest extends FormRequest
{
    public function authorize(): bool
    {
        return (bool) $this->user()?->isAdmin();
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $last = max(count((array) $this->input('options', [])) - 1, 0);

        return [
            'body' => ['required', 'string', 'max:2000'],
            'options' => ['required', 'array', 'min:2', 'max:'.Question::MAX_OPTIONS],
            'options.*' => ['required', 'string', 'max:500', 'distinct:ignore_case'],
            'correct_option' => ['required', 'integer', 'min:0', "max:{$last}"],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'options.min' => 'Minimal 2 opsi jawaban.',
            'options.max' => 'Maksimal '.Question::MAX_OPTIONS.' opsi jawaban.',
            'options.*.required' => 'Opsi jawaban tidak boleh kosong.',
            'options.*.distinct' => 'Opsi jawaban tidak boleh sama.',
            'correct_option.*' => 'Pilih satu jawaban benar.',
        ];
    }

    public function attributes(): array
    {
        return ['body' => 'pertanyaan'];
    }
}
