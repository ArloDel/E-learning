<?php

use App\Http\Controllers\Admin\CourseController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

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
    Route::get('courses', fn () => Inertia::render('student/courses/index'))
        ->name('courses.index');

    // Admin area.
    Route::middleware('role:admin')->prefix('admin')->name('admin.')->group(function () {
        Route::resource('courses', CourseController::class);
        Route::patch('courses/{course}/status', [CourseController::class, 'updateStatus'])
            ->name('courses.status');
    });
});

require __DIR__.'/settings.php';
require __DIR__.'/auth.php';
