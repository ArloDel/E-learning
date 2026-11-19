import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head } from '@inertiajs/react';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Course', href: '/courses' }];

// Placeholder: replaced by the course catalog in the student-view step.
export default function StudentCoursesIndex() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Course" />
            <div className="p-4 md:p-6 lg:p-8">
                <h1 className="text-2xl font-semibold tracking-tight">Course</h1>
            </div>
        </AppLayout>
    );
}
