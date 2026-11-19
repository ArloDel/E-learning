import InputError from '@/components/input-error';
import { Page, PageHeader } from '@/components/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CourseStatus } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import { Loader } from 'lucide-react';
import { type FormEventHandler } from 'react';

interface Props {
    course: { id: number; title: string; description: string; status: CourseStatus } | null;
}

type CourseForm = {
    title: string;
    description: string;
    status: CourseStatus;
};

const TITLE_MAX = 150;

export default function CourseFormPage({ course }: Props) {
    const isEdit = course !== null;
    const { data, setData, post, put, processing, errors } = useForm<CourseForm>({
        title: course?.title ?? '',
        description: course?.description ?? '',
        status: course?.status ?? 'draft',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Course', href: route('admin.courses.index') },
        ...(isEdit
            ? [
                  { title: course.title, href: route('admin.courses.show', course.id) },
                  { title: 'Edit', href: route('admin.courses.edit', course.id) },
              ]
            : [{ title: 'Tambah', href: route('admin.courses.create') }]),
    ];

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (isEdit) {
            put(route('admin.courses.update', course.id));
        } else {
            post(route('admin.courses.store'));
        }
    };

    const cancelHref = isEdit ? route('admin.courses.show', course.id) : route('admin.courses.index');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={isEdit ? `Edit ${course.title}` : 'Tambah course'} />
            <Page className="max-w-2xl">
                <PageHeader title={isEdit ? 'Edit course' : 'Tambah course'} />

                <form onSubmit={submit} className="flex flex-col gap-8" noValidate>
                    <div className="flex flex-col gap-2">
                        <div className="flex items-baseline justify-between">
                            <Label htmlFor="title">Judul</Label>
                            <span className="text-muted-foreground text-xs tabular-nums" aria-live="polite">
                                {data.title.length}/{TITLE_MAX}
                            </span>
                        </div>
                        <Input
                            id="title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            maxLength={TITLE_MAX}
                            required
                            autoFocus
                            aria-invalid={Boolean(errors.title)}
                            aria-describedby={errors.title ? 'title-error' : undefined}
                        />
                        <InputError id="title-error" message={errors.title} />
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="description">Deskripsi</Label>
                        <Textarea
                            id="description"
                            value={data.description}
                            onChange={(e) => setData('description', e.target.value)}
                            rows={6}
                            required
                            aria-invalid={Boolean(errors.description)}
                            aria-describedby={errors.description ? 'description-error' : 'description-hint'}
                        />
                        {errors.description ? (
                            <InputError id="description-error" message={errors.description} />
                        ) : (
                            <p id="description-hint" className="text-muted-foreground text-xs">
                                Tampil di katalog (2 baris pertama) dan halaman detail course.
                            </p>
                        )}
                    </div>

                    <div className="flex items-start justify-between gap-4">
                        <div className="flex flex-col gap-1">
                            <Label htmlFor="status">Publikasikan</Label>
                            <p className="text-muted-foreground text-xs">Course draft tidak terlihat oleh student.</p>
                        </div>
                        <Switch
                            id="status"
                            checked={data.status === 'published'}
                            onCheckedChange={(checked) => setData('status', checked ? 'published' : 'draft')}
                        />
                    </div>
                    <InputError message={errors.status} />

                    <div className="flex items-center gap-2">
                        <Button type="submit" disabled={processing}>
                            {processing && <Loader className="animate-spin" />}
                            {isEdit ? 'Simpan' : 'Buat course'}
                        </Button>
                        <Button variant="ghost" asChild>
                            <Link href={cancelHref}>Batal</Link>
                        </Button>
                    </div>
                </form>
            </Page>
        </AppLayout>
    );
}
