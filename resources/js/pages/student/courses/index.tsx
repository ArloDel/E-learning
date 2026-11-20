import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import StudentLayout from '@/layouts/student-layout';
import { type CatalogCourse, type Paginated } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface Props {
    courses: Paginated<CatalogCourse>;
    filters: { search: string };
    total: number;
}

export default function StudentCatalog({ courses, filters, total }: Props) {
    const [search, setSearch] = useState(filters.search);
    const [loading, setLoading] = useState(false);
    const firstRender = useRef(true);

    useEffect(() => {
        if (firstRender.current) {
            firstRender.current = false;
            return;
        }
        const timer = setTimeout(() => {
            router.get(
                route('courses.index'),
                { search: search || undefined },
                {
                    only: ['courses', 'filters'],
                    preserveState: true,
                    replace: true,
                    onStart: () => setLoading(true),
                    onFinish: () => setLoading(false),
                },
            );
        }, 300);
        return () => clearTimeout(timer);
    }, [search]);

    return (
        <StudentLayout>
            <Head title="Course" />
            <PageHeader
                title="Course"
                meta={total}
                action={
                    total > 0 ? (
                        <div className="relative w-full sm:w-72">
                            <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" strokeWidth={1.5} aria-hidden />
                            <Input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari course…"
                                aria-label="Cari course"
                                className="pl-9"
                            />
                        </div>
                    ) : undefined
                }
            />

            {total === 0 ? (
                <EmptyState title="Belum ada course yang dipublikasikan." />
            ) : loading ? (
                <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Memuat course">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="flex flex-col gap-2">
                            <Skeleton className="h-5 w-2/3" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-4/5" />
                        </div>
                    ))}
                </div>
            ) : courses.data.length === 0 ? (
                <EmptyState
                    title={`Tidak ada course yang cocok dengan "${filters.search}".`}
                    action={
                        <Button variant="outline" onClick={() => setSearch('')}>
                            Hapus pencarian
                        </Button>
                    }
                />
            ) : (
                <>
                    <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-3">
                        {courses.data.map((course) => (
                            <li key={course.slug} className="border-border border-b">
                                <Link href={route('courses.show', course.slug)} className="group flex h-full flex-col gap-2 py-6">
                                    <h2 className="text-base font-semibold group-hover:underline group-hover:underline-offset-4">{course.title}</h2>
                                    <p className="text-muted-foreground line-clamp-2 text-sm">{course.description}</p>
                                    <p className="text-muted-foreground mt-auto pt-2 text-xs tabular-nums">{course.lessons_count} lesson</p>
                                </Link>
                            </li>
                        ))}
                    </ul>

                    {courses.last_page > 1 && (
                        <nav className="flex items-center justify-between gap-4" aria-label="Paginasi">
                            <p className="text-muted-foreground text-xs tabular-nums">
                                Halaman {courses.current_page} dari {courses.last_page}
                            </p>
                            <div className="flex gap-2">
                                {courses.links[0].url && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={courses.links[0].url}>‹ Sebelumnya</Link>
                                    </Button>
                                )}
                                {courses.links[courses.links.length - 1].url && (
                                    <Button variant="outline" size="sm" asChild>
                                        <Link href={courses.links[courses.links.length - 1].url!}>Berikutnya ›</Link>
                                    </Button>
                                )}
                            </div>
                        </nav>
                    )}
                </>
            )}
        </StudentLayout>
    );
}
