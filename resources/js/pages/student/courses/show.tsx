import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import StudentLayout from '@/layouts/student-layout';
import { formatDuration, lessonNumber } from '@/lib/format';
import { type BreadcrumbItem, type StudentLesson } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { Play } from 'lucide-react';

interface Props {
    course: { slug: string; title: string; description: string; is_published: boolean };
    lessons: StudentLesson[];
    totalSeconds: number;
    firstPlayable: number | null;
}

/** "1 j 12 m" / "12 m" / "45 dtk" */
function totalLabel(seconds: number): string {
    if (seconds < 60) return `${seconds} dtk`;
    const h = Math.floor(seconds / 3600);
    const m = Math.round((seconds % 3600) / 60);
    return h > 0 ? `${h} j ${m} m` : `${m} m`;
}

export default function StudentCourseShow({ course, lessons, totalSeconds, firstPlayable }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Course', href: route('courses.index') },
        { title: course.title, href: route('courses.show', course.slug) },
    ];

    return (
        <StudentLayout breadcrumbs={breadcrumbs}>
            <Head title={course.title} />

            {!course.is_published && (
                <p className="border-border text-muted-foreground rounded-md border border-dashed px-4 py-2 text-sm">
                    Pratinjau admin — course ini masih draft dan tidak terlihat oleh student.
                </p>
            )}

            <section className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <h1 className="text-2xl font-semibold tracking-tight">{course.title}</h1>
                    {firstPlayable && (
                        <Button asChild>
                            <Link href={route('courses.lessons.show', [course.slug, firstPlayable])}>
                                <Play strokeWidth={1.5} />
                                Mulai belajar
                            </Link>
                        </Button>
                    )}
                </div>
                <p className="text-muted-foreground max-w-prose text-sm whitespace-pre-line">{course.description}</p>
            </section>

            <section className="flex flex-col gap-4">
                <h2 className="text-base font-semibold tabular-nums">
                    {lessons.length} lesson
                    {totalSeconds > 0 && <span className="text-muted-foreground font-normal"> · {totalLabel(totalSeconds)}</span>}
                </h2>

                {lessons.length === 0 ? (
                    <EmptyState title="Course ini belum punya lesson." />
                ) : (
                    <ol className="divide-border border-border divide-y border-y">
                        {lessons.map((lesson) => (
                            <li key={lesson.id}>
                                <Link
                                    href={route('courses.lessons.show', [course.slug, lesson.id])}
                                    className="hover:bg-muted flex items-center gap-4 px-2 py-3 transition-colors"
                                >
                                    <span className="text-muted-foreground w-6 text-sm tabular-nums">{lessonNumber(lesson.position)}</span>
                                    <span
                                        className={
                                            lesson.has_video || lesson.type === 'quiz'
                                                ? 'flex-1 text-sm font-medium'
                                                : 'text-muted-foreground flex-1 text-sm'
                                        }
                                    >
                                        {lesson.title}
                                    </span>
                                    {lesson.type === 'quiz' ? (
                                        <span className="text-muted-foreground text-xs tabular-nums">Soal · {lesson.questions_count}</span>
                                    ) : lesson.has_video ? (
                                        <span className="text-muted-foreground text-xs tabular-nums">{formatDuration(lesson.duration_seconds)}</span>
                                    ) : (
                                        <span className="text-muted-foreground text-xs">Video belum tersedia</span>
                                    )}
                                </Link>
                            </li>
                        ))}
                    </ol>
                )}
            </section>
        </StudentLayout>
    );
}
