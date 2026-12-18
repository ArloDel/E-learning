<?php

namespace App\Models;

use App\Enums\LessonType;
use Database\Factories\LessonFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\DB;

class Lesson extends Model
{
    /** @use HasFactory<LessonFactory> */
    use HasFactory;

    /**
     * Temporary offset used while rewriting positions so the
     * unique (course_id, position) index is never violated.
     */
    private const REORDER_OFFSET = 100000;

    protected $attributes = [
        'type' => LessonType::Material->value,
    ];

    protected $fillable = [
        'type',
        'title',
        'summary',
        'position',
    ];

    protected function casts(): array
    {
        return [
            'type' => LessonType::class,
            'position' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Lesson $lesson) {
            $lesson->position ??= $lesson->course->nextLessonPosition();
        });

        // Delete the video through Eloquent so its file is removed from disk.
        static::deleting(function (Lesson $lesson) {
            $lesson->video?->delete();
        });

        // Close the gap left in the ordering (1..n).
        static::deleted(function (Lesson $lesson) {
            static::resequence($lesson->course_id);
        });
    }

    /**
     * Rewrite positions for a course to 1..n following the given id order
     * (or the current order when none is given).
     *
     * @param  list<int>|null  $orderedIds
     */
    public static function resequence(int $courseId, ?array $orderedIds = null): void
    {
        DB::transaction(function () use ($courseId, $orderedIds) {
            $ids = $orderedIds ?? static::where('course_id', $courseId)->orderBy('position')->pluck('id')->all();

            static::where('course_id', $courseId)->increment('position', self::REORDER_OFFSET);

            foreach (array_values($ids) as $index => $id) {
                static::where('course_id', $courseId)->whereKey($id)->update(['position' => $index + 1]);
            }
        });
    }

    /**
     * @return BelongsTo<Course, $this>
     */
    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function isQuiz(): bool
    {
        return $this->type === LessonType::Quiz;
    }

    /**
     * @return HasMany<Question, $this>
     */
    public function questions(): HasMany
    {
        return $this->hasMany(Question::class)->oldest('id');
    }

    /**
     * @return HasOne<LessonVideo, $this>
     */
    public function video(): HasOne
    {
        return $this->hasOne(LessonVideo::class);
    }
}
