<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Question extends Model
{
    public const MAX_OPTIONS = 5;

    protected $fillable = ['body', 'options', 'correct_option'];

    protected function casts(): array
    {
        return [
            'options' => 'array',
            'correct_option' => 'integer',
        ];
    }

    /**
     * @return BelongsTo<Lesson, $this>
     */
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }
}
