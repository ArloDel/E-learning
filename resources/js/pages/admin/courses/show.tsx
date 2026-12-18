import { AddLessonDialog } from '@/components/add-lesson-dialog';
import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { Page } from '@/components/page';
import { SortableLessonList } from '@/components/sortable-lesson-list';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type Course, type Lesson } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

export default function AdminCourseShow({ course }: { course: Course }) {
    const [updatingStatus, setUpdatingStatus] = useState(false);
    const [confirmCourseDelete, setConfirmCourseDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // Local copy so reordering is optimistic; re-synced whenever the server sends new props.
    const [lessons, setLessons] = useState<Lesson[]>(course.lessons);
    const [savingOrder, setSavingOrder] = useState(false);
    const [addOpen, setAddOpen] = useState(false);
    const [lessonToDelete, setLessonToDelete] = useState<Lesson | null>(null);

    useEffect(() => setLessons(course.lessons), [course.lessons]);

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

    const reorder = (next: Lesson[]) => {
        const previous = lessons;
        setLessons(next);
        router.patch(
            route('admin.lessons.reorder', course.id),
            { ids: next.map((l) => l.id) },
            {
                preserveScroll: true,
                preserveState: true,
                onStart: () => setSavingOrder(true),
                onFinish: () => setSavingOrder(false),
                onError: (errors) => {
                    setLessons(previous);
                    toast.error(errors.ids ?? 'Urutan gagal disimpan.');
                },
            },
        );
    };

    const destroyLesson = () => {
        if (!lessonToDelete) return;
        router.delete(route('admin.lessons.destroy', lessonToDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setLessonToDelete(null);
            },
        });
    };

    const destroyCourse = () =>
        router.delete(route('admin.courses.destroy', course.id), {
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });

    const addButton = (
        <Button onClick={() => setAddOpen(true)}>
            <Plus strokeWidth={1.5} />
            Tambah lesson
        </Button>
    );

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
                                    <DropdownMenuItem
                                        className="text-destructive focus:text-destructive"
                                        onSelect={() => setConfirmCourseDelete(true)}
                                    >
                                        Hapus course
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    </div>
                    <p className="text-muted-foreground max-w-prose text-sm whitespace-pre-line">{course.description}</p>
                </section>

                <section className="flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 className="text-base font-semibold">
                            Lesson <span className="text-muted-foreground font-normal tabular-nums">· {lessons.length}</span>
                            {savingOrder && <span className="text-muted-foreground ml-2 text-xs font-normal">Menyimpan urutan…</span>}
                        </h2>
                        {lessons.length > 0 && addButton}
                    </div>

                    {lessons.length === 0 ? (
                        <EmptyState title="Course ini belum punya lesson." action={addButton} />
                    ) : (
                        <SortableLessonList lessons={lessons} onReorder={reorder} onDelete={setLessonToDelete} disabled={savingOrder} />
                    )}
                </section>
            </Page>

            <AddLessonDialog courseId={course.id} open={addOpen} onOpenChange={setAddOpen} />

            <ConfirmDelete
                open={lessonToDelete !== null}
                onOpenChange={(open) => !open && !deleting && setLessonToDelete(null)}
                title="Hapus lesson?"
                description={`"${lessonToDelete?.title}" dan ${lessonToDelete?.type === 'quiz' ? 'soalnya' : 'videonya'} akan dihapus permanen. Urutan lesson lain akan dirapatkan.`}
                onConfirm={destroyLesson}
                processing={deleting}
            />

            <ConfirmDelete
                open={confirmCourseDelete}
                onOpenChange={(open) => !deleting && setConfirmCourseDelete(open)}
                title="Hapus course?"
                description={`"${course.title}" beserta ${lessons.length} lesson-nya tidak akan tampil lagi untuk admin maupun student.`}
                onConfirm={destroyCourse}
                processing={deleting}
            />
        </AppLayout>
    );
}
