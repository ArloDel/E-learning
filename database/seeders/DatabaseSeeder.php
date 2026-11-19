<?php

namespace Database\Seeders;

use App\Enums\CourseStatus;
use App\Enums\Role;
use App\Models\Course;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Demo accounts and sample content (lessons have no video yet;
     * videos are uploaded through the admin UI).
     */
    public function run(): void
    {
        $admin = User::updateOrCreate(
            ['email' => 'admin@demo.test'],
            ['name' => 'Admin Demo', 'password' => 'password', 'role' => Role::Admin, 'email_verified_at' => now()],
        );

        User::updateOrCreate(
            ['email' => 'student@demo.test'],
            ['name' => 'Student Demo', 'password' => 'password', 'role' => Role::Student, 'email_verified_at' => now()],
        );

        $this->seedCourse($admin, 'Dasar Laravel', 'Membangun aplikasi web pertama dengan Laravel: routing, controller, Eloquent, hingga validasi form.', CourseStatus::Published, [
            ['Pengenalan', 'Gambaran umum Laravel dan struktur folder proyek.'],
            ['Routing', 'Mendefinisikan route, parameter, dan named route.'],
            ['Controller', 'Memindahkan logika dari route ke controller.'],
            ['Eloquent ORM', 'Model, relasi, dan query builder.'],
        ]);

        $this->seedCourse($admin, 'React dengan Inertia', 'Membuat antarmuka React yang terhubung langsung ke controller Laravel tanpa REST API terpisah.', CourseStatus::Draft, [
            ['Setup Inertia', 'Instalasi adapter dan root template.'],
            ['Shared Data & Props', 'Mengirim data dari server ke halaman React.'],
        ]);
    }

    /**
     * @param  list<array{0: string, 1: string}>  $lessons
     */
    private function seedCourse(User $admin, string $title, string $description, CourseStatus $status, array $lessons): void
    {
        if (Course::withTrashed()->where('title', $title)->exists()) {
            return;
        }

        $course = new Course(['title' => $title, 'description' => $description, 'status' => $status]);
        $course->creator()->associate($admin)->save();

        foreach ($lessons as [$lessonTitle, $summary]) {
            $course->lessons()->create(['title' => $lessonTitle, 'summary' => $summary]);
        }
    }
}
