import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import { Page, PageHeader } from '@/components/page';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import AppLayout from '@/layouts/app-layout';
import { relativeTime } from '@/lib/format';
import { type BreadcrumbItem, type CourseListItem, type Paginated } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { MoreHorizontal, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Props {
    courses: Paginated<CourseListItem>;
    filters: { search: string; status: string };
    total: number;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Course', href: '/admin/courses' }];

export default function AdminCoursesIndex({ courses, filters, total }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [status, setStatus] = useState(filters.status || 'all');
    const [loading, setLoading] = useState(false);
    const [toDelete, setToDelete] = useState<CourseListItem | null>(null);
    const [deleting, setDeleting] = useState(false);
    const firstRender = useRef(true);

    // Debounced filter: reload only the course list, keep input focus and scroll.
    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                route('admin.courses.index'),
                { search: search || undefined, status: status === 'all' ? undefined : status },
                {
                    only: ['courses', 'filters'],
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                    onStart: () => setLoading(true),
                    onFinish: () => setLoading(false),
                },
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search, status]);

    const destroy = () => {
        if (!toDelete) return;
        router.delete(route('admin.courses.destroy', toDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setToDelete(null);
            },
        });
    };

    const isFiltered = Boolean(filters.search || filters.status);
    const addButton = (
        <Button asChild>
            <Link href={route('admin.courses.create')}>
                <Plus strokeWidth={1.5} />
                Tambah course
            </Link>
        </Button>
    );

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Course" />
            <Page>
                <PageHeader title="Course" meta={total} action={total > 0 ? addButton : undefined} />

                {total === 0 ? (
                    <EmptyState title="Belum ada course." action={addButton} />
                ) : (
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-2 sm:flex-row">
                            <div className="relative sm:max-w-xs sm:flex-1">
                                <Search
                                    className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                    strokeWidth={1.5}
                                    aria-hidden
                                />
                                <Input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari judul…"
                                    aria-label="Cari judul course"
                                    className="pl-9"
                                />
                            </div>
                            <Select value={status} onValueChange={setStatus}>
                                <SelectTrigger className="sm:w-44" aria-label="Filter status">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua status</SelectItem>
                                    <SelectItem value="published">Published</SelectItem>
                                    <SelectItem value="draft">Draft</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {loading ? (
                            <ListSkeleton />
                        ) : courses.data.length === 0 && isFiltered ? (
                            <EmptyState
                                title="Tidak ada course yang cocok dengan filter."
                                action={
                                    <Button
                                        variant="outline"
                                        onClick={() => {
                                            setSearch('');
                                            setStatus('all');
                                        }}
                                    >
                                        Reset filter
                                    </Button>
                                }
                            />
                        ) : (
                            <>
                                {/* Desktop / tablet: table */}
                                <Table className="hidden md:table">
                                    <TableHeader>
                                        <TableRow className="hover:bg-transparent">
                                            <TableHead>Judul</TableHead>
                                            <TableHead className="w-36">Status</TableHead>
                                            <TableHead className="w-20 text-right">Lesson</TableHead>
                                            <TableHead className="w-40">Diubah</TableHead>
                                            <TableHead className="w-12">
                                                <span className="sr-only">Aksi</span>
                                            </TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {courses.data.map((course) => (
                                            <TableRow
                                                key={course.id}
                                                className="cursor-pointer"
                                                onClick={() => router.visit(route('admin.courses.show', course.id))}
                                            >
                                                <TableCell className="font-medium">
                                                    <Link
                                                        href={route('admin.courses.show', course.id)}
                                                        className="hover:underline"
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        {course.title}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>
                                                    <StatusBadge status={course.status} />
                                                </TableCell>
                                                <TableCell className="text-right tabular-nums">{course.lessons_count}</TableCell>
                                                <TableCell className="text-muted-foreground">{relativeTime(course.updated_at)}</TableCell>
                                                <TableCell onClick={(e) => e.stopPropagation()}>
                                                    <RowMenu course={course} onDelete={() => setToDelete(course)} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>

                                {/* Mobile: stacked list */}
                                <ul className="divide-border border-border divide-y border-y md:hidden">
                                    {courses.data.map((course) => (
                                        <li key={course.id} className="flex items-start gap-2 py-4">
                                            <Link href={route('admin.courses.show', course.id)} className="flex min-w-0 flex-1 flex-col gap-2">
                                                <span className="truncate font-medium">{course.title}</span>
                                                <span className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                                                    <StatusBadge status={course.status} />
                                                    <span className="tabular-nums">{course.lessons_count} lesson</span>
                                                    <span>·</span>
                                                    <span>{relativeTime(course.updated_at)}</span>
                                                </span>
                                            </Link>
                                            <RowMenu course={course} onDelete={() => setToDelete(course)} />
                                        </li>
                                    ))}
                                </ul>

                                <Pagination courses={courses} />
                            </>
                        )}
                    </div>
                )}
            </Page>

            <ConfirmDelete
                open={toDelete !== null}
                onOpenChange={(open) => !open && !deleting && setToDelete(null)}
                title="Hapus course?"
                description={`"${toDelete?.title}" beserta lesson-nya tidak akan tampil lagi untuk admin maupun student.`}
                onConfirm={destroy}
                processing={deleting}
            />
        </AppLayout>
    );
}

function RowMenu({ course, onDelete }: { course: CourseListItem; onDelete: () => void }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${course.title}`}>
                    <MoreHorizontal strokeWidth={1.5} />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuItem asChild>
                    <Link href={route('admin.courses.show', course.id)}>Kelola lesson</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                    <Link href={route('admin.courses.edit', course.id)}>Edit</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onDelete}>
                    Hapus
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

function Pagination({ courses }: { courses: Paginated<CourseListItem> }) {
    if (courses.last_page <= 1) return null;

    return (
        <nav className="flex items-center justify-between gap-4" aria-label="Paginasi">
            <p className="text-muted-foreground text-xs tabular-nums">
                {courses.from}–{courses.to} dari {courses.total}
            </p>
            <div className="flex gap-1">
                {courses.links.map((link, i) => {
                    const label = i === 0 ? '‹' : i === courses.links.length - 1 ? '›' : link.label;
                    return link.url ? (
                        <Button key={i} variant={link.active ? 'outline' : 'ghost'} size="sm" className="min-w-9 tabular-nums" asChild>
                            <Link href={link.url} preserveScroll preserveState>
                                {label}
                            </Link>
                        </Button>
                    ) : (
                        <Button key={i} variant="ghost" size="sm" className="min-w-9 tabular-nums" disabled>
                            {label}
                        </Button>
                    );
                })}
            </div>
        </nav>
    );
}

function ListSkeleton() {
    return (
        <div className="flex flex-col gap-4 py-2" aria-busy="true" aria-label="Memuat course">
            {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
            ))}
        </div>
    );
}
