<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    private const OFFSET = 100000;

    /**
     * A lesson is either material or a quiz. Lessons that mixed both keep their
     * material; their questions move to a new quiz lesson placed right after.
     */
    public function up(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->string('type', 20)->default('material')->after('course_id');
        });

        $mixedIds = DB::table('questions')->distinct()->pluck('lesson_id');

        foreach ($mixedIds as $id) {
            DB::transaction(function () use ($id) {
                $lesson = DB::table('lessons')->find($id);

                // Open a slot in two steps so the unique (course_id, position) index holds.
                DB::table('lessons')
                    ->where('course_id', $lesson->course_id)
                    ->where('position', '>', $lesson->position)
                    ->increment('position', self::OFFSET);
                DB::table('lessons')
                    ->where('course_id', $lesson->course_id)
                    ->where('position', '>', self::OFFSET)
                    ->decrement('position', self::OFFSET - 1);

                $quizId = DB::table('lessons')->insertGetId([
                    'course_id' => $lesson->course_id,
                    'type' => 'quiz',
                    'title' => Str::limit("Soal: {$lesson->title}", 147),
                    'position' => $lesson->position + 1,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);

                DB::table('questions')->where('lesson_id', $id)->update(['lesson_id' => $quizId]);
            });
        }
    }

    public function down(): void
    {
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropColumn('type');
        });
    }
};
