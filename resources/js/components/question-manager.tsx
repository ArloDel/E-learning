import { ConfirmDelete } from '@/components/confirm-delete';
import { EmptyState } from '@/components/empty-state';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { type Question } from '@/types';
import { router, useForm } from '@inertiajs/react';
import { Check, Loader, Plus, X } from 'lucide-react';
import { useState, type FormEventHandler } from 'react';

const LETTERS = 'ABCDE';

type QuestionForm = { body: string; options: string[]; correct_option: number };

const blank: QuestionForm = { body: '', options: ['', ''], correct_option: 0 };

/**
 * Multiple-choice questions of one lesson: list + add/edit dialog + delete.
 */
export function QuestionManager({ lessonId, questions, maxOptions }: { lessonId: number; questions: Question[]; maxOptions: number }) {
    const [editing, setEditing] = useState<Question | 'new' | null>(null);
    const [toDelete, setToDelete] = useState<Question | null>(null);
    const [deleting, setDeleting] = useState(false);

    const destroy = () => {
        if (!toDelete) return;
        router.delete(route('admin.questions.destroy', toDelete.id), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => {
                setDeleting(false);
                setToDelete(null);
            },
        });
    };

    const addButton = (
        <Button variant="outline" onClick={() => setEditing('new')}>
            <Plus strokeWidth={1.5} />
            Tambah soal
        </Button>
    );

    return (
        <section className="flex flex-col gap-4" aria-labelledby="questions-heading">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 id="questions-heading" className="text-base font-semibold">
                    Soal pilihan ganda <span className="text-muted-foreground font-normal tabular-nums">· {questions.length}</span>
                </h2>
                {questions.length > 0 && addButton}
            </div>

            {questions.length === 0 ? (
                <EmptyState title="Lesson ini belum punya soal." action={addButton} />
            ) : (
                <ol className="divide-border border-border divide-y border-y">
                    {questions.map((q, i) => (
                        <li key={q.id} className="flex items-start gap-4 py-4">
                            <span className="text-muted-foreground w-6 shrink-0 pt-0.5 text-sm tabular-nums">{i + 1}.</span>
                            <div className="flex min-w-0 flex-1 flex-col gap-2">
                                <p className="text-sm font-medium whitespace-pre-line">{q.body}</p>
                                <ul className="flex flex-col gap-1">
                                    {q.options.map((option, j) => {
                                        const correct = j === q.correct_option;
                                        return (
                                            <li
                                                key={j}
                                                className={correct ? 'flex gap-2 text-sm font-medium' : 'text-muted-foreground flex gap-2 text-sm'}
                                            >
                                                <span className="w-4 shrink-0">{LETTERS[j]}.</span>
                                                <span className="min-w-0 flex-1">{option}</span>
                                                {correct && (
                                                    <span className="inline-flex items-center gap-1 text-xs">
                                                        <Check className="size-3.5" strokeWidth={1.5} aria-hidden />
                                                        Benar
                                                    </span>
                                                )}
                                            </li>
                                        );
                                    })}
                                </ul>
                            </div>
                            <div className="flex shrink-0">
                                <Button variant="ghost" size="sm" onClick={() => setEditing(q)}>
                                    Edit
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => setToDelete(q)}>
                                    Hapus
                                </Button>
                            </div>
                        </li>
                    ))}
                </ol>
            )}

            {editing !== null && (
                <QuestionDialog
                    lessonId={lessonId}
                    question={editing === 'new' ? null : editing}
                    maxOptions={maxOptions}
                    onClose={() => setEditing(null)}
                />
            )}

            <ConfirmDelete
                open={toDelete !== null}
                onOpenChange={(open) => !open && !deleting && setToDelete(null)}
                title="Hapus soal?"
                description="Soal dan opsi jawabannya akan dihapus permanen."
                onConfirm={destroy}
                processing={deleting}
            />
        </section>
    );
}

function QuestionDialog({
    lessonId,
    question,
    maxOptions,
    onClose,
}: {
    lessonId: number;
    question: Question | null;
    maxOptions: number;
    onClose: () => void;
}) {
    const { data, setData, post, put, processing, errors } = useForm<QuestionForm>(
        question ? { body: question.body, options: [...question.options], correct_option: question.correct_option } : blank,
    );
    const errorFor = (key: string) => (errors as Record<string, string | undefined>)[key];

    const setOption = (i: number, value: string) =>
        setData(
            'options',
            data.options.map((o, j) => (j === i ? value : o)),
        );

    const removeOption = (i: number) => {
        const correct = data.correct_option;
        setData({
            ...data,
            options: data.options.filter((_, j) => j !== i),
            correct_option: correct === i ? 0 : correct > i ? correct - 1 : correct,
        });
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        const options = { preserveScroll: true, onSuccess: onClose };
        if (question) put(route('admin.questions.update', question.id), options);
        else post(route('admin.questions.store', lessonId), options);
    };

    return (
        <Dialog open onOpenChange={(open) => !open && !processing && onClose()}>
            <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
                <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
                    <DialogHeader>
                        <DialogTitle>{question ? 'Edit soal' : 'Tambah soal'}</DialogTitle>
                        <DialogDescription>Pilihan ganda, 2–{maxOptions} opsi, satu jawaban benar.</DialogDescription>
                    </DialogHeader>

                    <div className="flex flex-col gap-2">
                        <Label htmlFor="question-body">Pertanyaan</Label>
                        <Textarea
                            id="question-body"
                            value={data.body}
                            onChange={(e) => setData('body', e.target.value)}
                            rows={3}
                            autoFocus
                            aria-invalid={Boolean(errors.body)}
                        />
                        <InputError message={errors.body} />
                    </div>

                    <fieldset className="flex flex-col gap-2">
                        <legend className="mb-2 text-sm font-medium">Opsi jawaban — pilih yang benar</legend>
                        {data.options.map((option, i) => (
                            <div key={i} className="flex flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <input
                                        type="radio"
                                        name="correct_option"
                                        checked={data.correct_option === i}
                                        onChange={() => setData('correct_option', i)}
                                        className="accent-primary size-4 shrink-0"
                                        aria-label={`Opsi ${LETTERS[i]} benar`}
                                    />
                                    <span className="text-muted-foreground w-4 text-sm">{LETTERS[i]}.</span>
                                    <Input
                                        value={option}
                                        onChange={(e) => setOption(i, e.target.value)}
                                        maxLength={500}
                                        aria-label={`Opsi ${LETTERS[i]}`}
                                        aria-invalid={Boolean(errorFor(`options.${i}`))}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => removeOption(i)}
                                        disabled={data.options.length <= 2}
                                        aria-label={`Hapus opsi ${LETTERS[i]}`}
                                    >
                                        <X strokeWidth={1.5} />
                                    </Button>
                                </div>
                                <InputError message={errorFor(`options.${i}`)} className="pl-12" />
                            </div>
                        ))}
                        <InputError message={errorFor('options') ?? errorFor('correct_option')} />
                        <Button
                            type="button"
                            variant="ghost"
                            className="self-start"
                            onClick={() => setData('options', [...data.options, ''])}
                            disabled={data.options.length >= maxOptions}
                        >
                            <Plus strokeWidth={1.5} />
                            Tambah opsi
                            <span className="text-muted-foreground text-xs tabular-nums">
                                ({data.options.length}/{maxOptions})
                            </span>
                        </Button>
                    </fieldset>

                    <DialogFooter className="gap-2">
                        <Button type="button" variant="ghost" onClick={onClose} disabled={processing}>
                            Batal
                        </Button>
                        <Button type="submit" disabled={processing}>
                            {processing && <Loader className="animate-spin" />}
                            Simpan soal
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
