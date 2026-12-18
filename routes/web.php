<?php

use App\Http\Controllers\Admin\CourseController;
use App\Http\Controllers\Admin\LessonController;
use App\Http\Controllers\Admin\LessonVideoController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Student\CheckAnswerController;
use App\Http\Controllers\Student\CourseController as StudentCourseController;
use App\Http\Controllers\VideoStreamController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
| "/" and "/dashboard" both send the user to the landing page for their role.
*/
Route::get('/', function (Request $request) {
    return $request->user()
        ? redirect()->route($request->user()->homeRoute())
        : redirect()->route('login');
})->name('home');

Route::middleware('auth')->group(function () {
    Route::get('dashboard', fn (Request $request) => redirect()->route($request->user()->homeRoute()))
        ->name('dashboard');

    // Student area (admins may open it to preview what students see).
    Route::get('courses', [StudentCourseController::class, 'index'])->name('courses.index');
    Route::get('courses/{course:slug}', [StudentCourseController::class, 'show'])->name('courses.show');
    Route::get('courses/{course:slug}/lessons/{lesson}', [StudentCourseController::class, 'lesson'])
        ->scopeBindings()
        ->name('courses.lessons.show');
    Route::post('questions/{question}/check', CheckAnswerController::class)->name('questions.check');

    // Private video stream (authorized per request, supports Range).
    Route::get('lessons/{lesson}/video', VideoStreamController::class)->name('lessons.video');

    // Admin area.
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::resource('courses', CourseController::class);
        Route::patch('courses/{course}/status', [CourseController::class, 'updateStatus'])
            ->name('courses.status');

        Route::post('courses/{course}/lessons', [LessonController::class, 'store'])->name('lessons.store');
        Route::patch('courses/{course}/lessons/reorder', [LessonController::class, 'reorder'])->name('lessons.reorder');
        Route::get('lessons/{lesson}/edit', [LessonController::class, 'edit'])->name('lessons.edit');
        Route::put('lessons/{lesson}', [LessonController::class, 'update'])->name('lessons.update');
        Route::delete('lessons/{lesson}', [LessonController::class, 'destroy'])->name('lessons.destroy');

        Route::post('lessons/{lesson}/video', [LessonVideoController::class, 'init'])->name('videos.init');
        Route::delete('lessons/{lesson}/video', [LessonVideoController::class, 'destroy'])->name('videos.destroy');
        Route::post('videos/{video}/file', [LessonVideoController::class, 'upload'])->name('videos.upload');
        Route::post('videos/{video}/fail', [LessonVideoController::class, 'fail'])->name('videos.fail');

        Route::post('lessons/{lesson}/questions', [QuestionController::class, 'store'])->name('questions.store');
        Route::put('questions/{question}', [QuestionController::class, 'update'])->name('questions.update');
        Route::delete('questions/{question}', [QuestionController::class, 'destroy'])->name('questions.destroy');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
