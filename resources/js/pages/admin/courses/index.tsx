import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Course', href: '/admin/courses' }];

// Placeholder: replaced by the course table in the course-management step.
export default function AdminCoursesIndex() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Course" />
            <div className="p-4 md:p-6 lg:p-8">
                <h1 className="text-2xl font-semibold tracking-tight">Course</h1>
            </div>
        </AppLayout>
    );
}
