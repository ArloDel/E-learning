import { LucideIcon } from 'lucide-react';

export interface Auth {
    user: User;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
}

export interface SharedData {
    name: string;
    auth: Auth;
    flash: { success: string | null; error: string | null };
    [key: string]: unknown;
}

export type Role = 'admin' | 'student';

export interface User {
    id: number;
    name: string;
    email: string;
    role: Role;
    avatar?: string;
    email_verified_at: string | null;
    created_at: string;
    updated_at: string;
    [key: string]: unknown; // This allows for additional properties...
}

export type CourseStatus = 'draft' | 'published';
export type LessonType = 'material' | 'quiz';
export type VideoStatus = 'uploading' | 'ready' | 'failed';

export interface LessonVideo {
    id: number;
    status: VideoStatus;
    original_name: string;
    duration_seconds: number | null;
    error_message: string | null;
}

export interface Lesson {
    id: number;
    type: LessonType;
    title: string;
    summary: string | null;
    position: number;
    questions_count: number;
    video: LessonVideo | null;
}

export interface CourseListItem {
    id: number;
    title: string;
    status: CourseStatus;
    lessons_count: number;
    updated_at: string;
}

export interface Course {
    id: number;
    title: string;
    slug: string;
    description: string;
    status: CourseStatus;
    published_at: string | null;
    lessons: Lesson[];
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
}

export interface CatalogCourse {
    slug: string;
    title: string;
    description: string;
    lessons_count: number;
}

export interface StudentLesson {
    id: number;
    type: LessonType;
    questions_count: number;
    title: string;
    position: number;
    has_video: boolean;
    duration_seconds: number | null;
}

export interface Question {
    id: number;
    body: string;
    options: string[];
    correct_option: number;
}

/** What students receive: the answer key stays on the server. */
export type StudentQuestion = Omit<Question, 'correct_option'>;
