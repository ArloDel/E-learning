import { LessonQuiz } from '@/components/lesson-quiz';
import { Button } from '@/components/ui/button';
import { VideoPlaceholder, VideoPlayer } from '@/components/video-player';
import StudentLayout from '@/layouts/student-layout';
import { formatDuration, lessonNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type BreadcrumbItem, type StudentLesson, type StudentQuestion } from '@/types';
import { Head, Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface Props {
    course: { slug: string; title: string; is_published: boolean };
    lesson: StudentLesson & { summary: string | null };
    lessons: StudentLesson[];
    previous: StudentLesson | null;
    next: StudentLesson | null;
    questions: StudentQuestion[];
}

export default function StudentLessonShow({ course, lesson, lessons, previous, next, questions }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Course', href: route('courses.index') },
        { title: course.title, href: route('courses.show', course.slug) },
        { title: lesson.title, href: route('courses.lessons.show', [course.slug, lesson.id]) },
    ];
    const isQuiz = lesson.type === 'quiz';
    const lessonHref = (id: number) => route('courses.lessons.show', [course.slug, id]);

    return (
        <StudentLayout breadcrumbs={breadcrumbs}>
            <Head title={`${lesson.title} · ${course.title}`} />

            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_280px]">
                <article className="flex min-w-0 flex-col gap-4">
                    {isQuiz ? null : lesson.has_video ? (
                        <VideoPlayer lessonId={lesson.id} className="-mx-4 w-[calc(100%+2rem)] rounded-none sm:mx-0 sm:w-full sm:rounded-lg" />
                    ) : (
                        <VideoPlaceholder message="Video belum tersedia" />
                    )}

                    <div className="flex flex-col gap-1">
                        <p className="text-muted-foreground text-xs tabular-nums">
                            {isQuiz ? 'Soal' : 'Materi'} · Lesson {lesson.position} dari {lessons.length}
                            {lesson.duration_seconds ? ` · ${formatDuration(lesson.duration_seconds)}` : ''}
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">{lesson.title}</h1>
                    </div>
                    {lesson.summary && <p className="text-muted-foreground max-w-prose text-sm whitespace-pre-line">{lesson.summary}</p>}

                    {/* Keyed by lesson so answers reset when moving to another lesson. */}
                    {isQuiz && <LessonQuiz key={lesson.id} questions={questions} />}

                    <nav className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between" aria-label="Navigasi lesson">
                        {previous ? (
                            <Button variant="ghost" asChild className="justify-start">
                                <Link href={lessonHref(previous.id)}>
                                    <ArrowLeft strokeWidth={1.5} />
                                    <span className="truncate">Sebelumnya</span>
                                </Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        {next ? (
                            <Button asChild>
                                <Link href={lessonHref(next.id)}>
                                    <span className="truncate">Berikutnya: {next.title}</span>
                                    <ArrowRight strokeWidth={1.5} />
                                </Link>
                            </Button>
                        ) : (
                            <Button variant="outline" asChild>
                                <Link href={route('courses.show', course.slug)}>Kembali ke course</Link>
                            </Button>
                        )}
                    </nav>
                </article>

                <aside className="flex flex-col gap-2" aria-label="Daftar lesson">
                    <h2 className="text-sm font-semibold">{course.title}</h2>
                    <ol className="flex flex-col">
                        {lessons.map((item) => {
                            const active = item.id === lesson.id;
                            return (
                                <li key={item.id}>
                                    <Link
                                        href={lessonHref(item.id)}
                                        aria-current={active ? 'page' : undefined}
                                        preserveScroll
                                        className={cn(
                                            'hover:bg-muted flex items-center gap-2 border-l-2 py-2 pr-2 pl-3 text-sm transition-colors',
                                            active ? 'border-foreground font-semibold' : 'border-transparent',
                                            item.type === 'material' && !item.has_video && !active && 'text-muted-foreground',
                                        )}
                                    >
                                        <span className="text-muted-foreground w-5 shrink-0 text-xs tabular-nums">{lessonNumber(item.position)}</span>
                                        <span className="min-w-0 flex-1 truncate">{item.title}</span>
                                        {item.type === 'quiz' && <span className="text-muted-foreground text-xs font-normal">Soal</span>}
                                        {item.has_video && item.duration_seconds ? (
                                            <span className="text-muted-foreground text-xs font-normal tabular-nums">
                                                {formatDuration(item.duration_seconds)}
                                            </span>
                                        ) : null}
                                    </Link>
                                </li>
                            );
                        })}
                    </ol>
                </aside>
            </div>
        </StudentLayout>
    );
}
