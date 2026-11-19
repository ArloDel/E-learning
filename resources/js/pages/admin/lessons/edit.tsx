import InputError from '@/components/input-error';
import { Page } from '@/components/page';
import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type LessonVideo } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { Loader } from 'lucide-react';
import { type FormEventHandler } from 'react';

interface Props {
    course: { id: number; title: string };
    lesson: {
        id: number;
        title: string;
        summary: string | null;
        position: number;
        video: (LessonVideo & { size_bytes: number | null }) | null;
    };
    lessonCount: number;
}

type LessonForm = { title: string; summary: string };

export default function AdminLessonEdit({ course, lesson, lessonCount }: Props) {
    const { data, setData, put, processing, errors, isDirty } = useForm<LessonForm>({
        title: lesson.title,
        summary: lesson.summary ?? '',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Course', href: route('admin.courses.index') },
        { title: course.title, href: route('admin.courses.show', course.id) },
        { title: lesson.title, href: route('admin.lessons.edit', lesson.id) },
    ];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        put(route('admin.lessons.update', lesson.id), { preserveScroll: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edit ${lesson.title}`} />
            <Page>
                <div className="flex flex-col gap-1">
                    <p className="text-muted-foreground text-xs tabular-nums">
                        Lesson {lesson.position} dari {lessonCount}
                    </p>
                    <h1 className="text-2xl font-semibold tracking-tight">{lesson.title}</h1>
                </div>

                <div className="grid gap-12 lg:grid-cols-2">
                    <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                        <h2 className="text-base font-semibold">Detail</h2>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="title">Judul</Label>
                            <Input
                                id="title"
                                value={data.title}
                                onChange={(e) => setData('title', e.target.value)}
                                maxLength={150}
                                aria-invalid={Boolean(errors.title)}
                                aria-describedby={errors.title ? 'title-error' : undefined}
                            />
                            <InputError id="title-error" message={errors.title} />
                        </div>

                        <div className="flex flex-col gap-2">
                            <Label htmlFor="summary">
                                Ringkasan <span className="text-muted-foreground font-normal">(opsional)</span>
                            </Label>
                            <Textarea id="summary" value={data.summary} onChange={(e) => setData('summary', e.target.value)} rows={5} />
                            <InputError message={errors.summary} />
                        </div>

                        <div className="flex items-center gap-2">
                            <Button type="submit" disabled={processing || !isDirty}>
                                {processing && <Loader className="animate-spin" />}
                                Simpan
                            </Button>
                            <Button variant="ghost" asChild>
                                <Link href={route('admin.courses.show', course.id)}>Kembali ke course</Link>
                            </Button>
                        </div>
                    </form>

                    <section className="flex flex-col gap-6" aria-labelledby="video-heading">
                        <div className="flex items-center justify-between gap-4">
                            <h2 id="video-heading" className="text-base font-semibold">
                                Video
                            </h2>
                            <StatusBadge status={lesson.video?.status ?? 'none'} />
                        </div>
                        <div className="border-border bg-muted text-muted-foreground flex aspect-video items-center justify-center rounded-lg border border-dashed p-6 text-center text-sm">
                            {lesson.video ? <span className="font-mono">{lesson.video.original_name}</span> : 'Belum ada video untuk lesson ini.'}
                        </div>
                    </section>
                </div>
            </Page>
        </AppLayout>
    );
}
