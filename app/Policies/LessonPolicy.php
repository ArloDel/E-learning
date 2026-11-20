<?php

namespace App\Policies;

use App\Models\Lesson;
use App\Models\User;

class LessonPolicy
{
    /**
     * Viewing a lesson page: admins always; students only in published courses.
     */
    public function view(User $user, Lesson $lesson): bool
    {
        if ($lesson->course === null) {
            return false; // soft-deleted course
        }

        return $user->isAdmin() || $lesson->course->isPublished();
    }

    /**
     * Streaming the video file: same as view, and the video must be ready.
     */
    public function streamVideo(User $user, Lesson $lesson): bool
    {
        return $this->view($user, $lesson) && (bool) $lesson->video?->isReady();
    }
}
