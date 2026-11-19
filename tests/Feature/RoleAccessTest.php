<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RoleAccessTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_login()
    {
        $this->get('/')->assertRedirect(route('login'));
        $this->get('/courses')->assertRedirect(route('login'));
        $this->get('/admin/courses')->assertRedirect(route('login'));
    }

    public function test_home_and_dashboard_redirect_by_role()
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->create();

        $this->actingAs($admin)->get('/')->assertRedirect(route('admin.courses.index'));
        $this->actingAs($admin)->get('/dashboard')->assertRedirect(route('admin.courses.index'));
        $this->actingAs($student)->get('/')->assertRedirect(route('courses.index'));
        $this->actingAs($student)->get('/dashboard')->assertRedirect(route('courses.index'));
    }

    public function test_logged_in_users_visiting_login_go_to_their_home()
    {
        $this->actingAs(User::factory()->admin()->create())
            ->get('/login')
            ->assertRedirect(route('admin.courses.index'));
    }

    public function test_students_cannot_access_admin_area()
    {
        $this->actingAs(User::factory()->create())
            ->get('/admin/courses')
            ->assertForbidden();
    }

    public function test_admins_can_access_admin_and_student_areas()
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get('/admin/courses')->assertOk();
        $this->actingAs($admin)->get('/courses')->assertOk();
    }

    public function test_students_can_access_student_area()
    {
        $this->actingAs(User::factory()->create())->get('/courses')->assertOk();
    }
}
