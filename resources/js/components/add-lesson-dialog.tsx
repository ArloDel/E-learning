import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useForm } from '@inertiajs/react';
import { Loader } from 'lucide-react';
import { type FormEventHandler } from 'react';

type LessonForm = { title: string; summary: string };

/**
 * Adds a lesson without leaving the course page. New lessons go to the end of the list.
 */
export function AddLessonDialog({ courseId, open, onOpenChange }: { courseId: number; open: boolean; onOpenChange: (open: boolean) => void }) {
    const { data, setData, post, processing, errors, reset, clearErrors } = useForm<LessonForm>({ title: '', summary: '' });

    const close = (next: boolean) => {
        if (!next) {
            reset();
            clearErrors();
        }
        onOpenChange(next);
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('admin.lessons.store', courseId), {
            preserveScroll: true,
            onSuccess: () => close(false),
        });
    };

    return (
        <Dialog open={open} onOpenChange={close}>
            <DialogContent>
                <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                    <DialogHeader>
                        <DialogTitle>Tambah lesson</DialogTitle>
                        <DialogDescription>Lesson baru ditaruh di urutan terakhir. Video bisa diunggah setelahnya.</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="lesson-title">Judul</Label>
                        <Input
                            id="lesson-title"
                            value={data.title}
                            onChange={(e) => setData('title', e.target.value)}
                            maxLength={150}
                            autoFocus
                            aria-invalid={Boolean(errors.title)}
                            aria-describedby={errors.title ? 'lesson-title-error' : undefined}
                        />
                        <InputError id="lesson-title-error" message={errors.title} />
                    </div>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="lesson-summary">
                            Ringkasan <span className="text-muted-foreground font-normal">(opsional)</span>
                        </Label>
                        <Textarea id="lesson-summary" value={data.summary} onChange={(e) => setData('summary', e.target.value)} rows={3} />
                        <InputError message={errors.summary} />
                    </div>

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="ghost" onClick={() => close(false)} disabled={processing}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <Loader className="animate-spin" />}
                            Tambah lesson
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
