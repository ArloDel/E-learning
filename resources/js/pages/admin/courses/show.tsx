import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { Page } from '@/components/page';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import AppLayout from '@/layouts/app-layout';
import { lessonNumber } from '@/lib/format';
import { type BreadcrumbItem, type Course } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

export default function AdminCourseShow({ course }: { course: Course }) {
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [confirmOpen, setConfirmOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Course', href: route('admin.courses.index') },
        { title: course.title, href: route('admin.courses.show', course.id) },
    ];

    const toggleStatus = (published: boolean) => {
        router.patch(
            route('admin.courses.status', course.id),
            { status: published ? 'published' : 'draft' },
            {
                preserveScroll: true,
                onStart: () => setUpdatingStatus(true),
                onFinish: () => setUpdatingStatus(false),
            },
        );
    };

    const destroy = () =>
        router.delete(route('admin.courses.destroy', course.id), {
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={course.title} />
            <Page>
                {/* Course header: no box, sits on the page background */}
                <section className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="flex min-w-0 flex-col gap-2">
                            <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
                            <StatusBadge status={course.status} className="self-start" />
                        </div>
                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <Label htmlFor="publish" className="text-sm font-normal">
                                    Dipublikasikan
                                </Label>
                                <Switch
                                    id="publish"
                                    checked={course.status === 'published'}
                                    onCheckedChange={toggleStatus}
                                    disabled={updatingStatus}
                                />
                            </div>
                            <Button variant="ghost" asChild>
                                <Link href={route('admin.courses.edit', course.id)}>Edit</Link>
                            </Button>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" aria-label="Aksi lain">
                                        <MoreHorizontal strokeWidth={1.5} />
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem asChild>
                                        <a href={route('courses.index')}>Lihat sebagai student</a>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setConfirmOpen(true)}>
                                        Hapus course
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                    <p className="text-muted-foreground max-w-prose text-sm whitespace-pre-line">{course.description}</p>
                </section>

                {/* Lessons (read-only for now; management is added in the lesson step) */}
                <section className="flex flex-col gap-4">
                    <h2 className="text-base font-semibold">
                        Lesson <span className="text-muted-foreground font-normal tabular-nums">· {course.lessons.length}</span>
                    </h2>

                    {course.lessons.length === 0 ? (
                        <EmptyState title="Course ini belum punya lesson." />
                    ) : (
                        <ol className="divide-border border-border divide-y border-y">
                            {course.lessons.map((lesson) => (
                                <li key={lesson.id} className="flex items-center gap-4 py-3">
                                    <span className="text-muted-foreground w-6 text-sm tabular-nums">{lessonNumber(lesson.position)}</span>
                                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{lesson.title}</span>
                                    <StatusBadge status={lesson.video?.status ?? 'none'} />
                                </li>
                            ))}
                        </ol>
                    )}
                </section>
            </Page>

            <ConfirmDelete
                open={confirmOpen}
                onOpenChange={(open) => !deleting && setConfirmOpen(open)}
                title="Hapus course?"
                description={`"${course.title}" beserta ${course.lessons.length} lesson-nya tidak akan tampil lagi untuk admin maupun student.`}
                onConfirm={destroy}
                processing={deleting}
            />
        </AppLayout>
    );
}
