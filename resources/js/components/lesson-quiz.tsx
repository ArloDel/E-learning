import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { type StudentQuestion } from '@/types';
import axios from 'axios';
import { Check, Loader, X } from 'lucide-react';
import { useState, type FormEventHandler } from 'react';

const LETTERS = 'ABCDE';

type Result = 'correct' | 'wrong' | 'error';

/**
 * Questions of a quiz lesson. Answers are checked on the server and not stored.
 */
export function LessonQuiz({ questions }: { questions: StudentQuestion[] }) {
    if (questions.length === 0) return <EmptyState title="Soal belum tersedia." />;

    return (
        <section className="flex flex-col gap-4" aria-labelledby="quiz-heading">
            <h2 id="quiz-heading" className="text-base font-semibold">
                Pilihan ganda <span className="text-muted-foreground font-normal tabular-nums">· {questions.length}</span>
            </h2>
            <ol className="divide-border border-border divide-y border-y">
                {questions.map((question, i) => (
                    <li key={question.id} className="py-6">
                        <QuizQuestion question={question} number={i + 1} />
                    </li>
                ))}
            </ol>
        </section>
    );
}

function QuizQuestion({ question, number }: { question: StudentQuestion; number: number }) {
    const [selected, setSelected] = useState<number | null>(null);
    const [result, setResult] = useState<Result | null>(null);
    const [checking, setChecking] = useState(false);

    const check: FormEventHandler = async (e) => {
        e.preventDefault();
        setChecking(true);
        try {
            const { data } = await axios.post<{ correct: boolean }>(route('questions.check', question.id), { option: selected });
            setResult(data.correct ? 'correct' : 'wrong');
        } catch {
            setResult('error');
        } finally {
            setChecking(false);
        }
    };

    return (
        <form onSubmit={check} className="flex flex-col gap-4">
            <fieldset disabled={checking} className="flex min-w-0 flex-col gap-1">
                <legend className="mb-2 text-sm font-medium whitespace-pre-line">
                    {number}. {question.body}
                </legend>
                {question.options.map((option, i) => (
                    <label key={i} className="hover:bg-muted flex min-h-10 cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm">
                        <input
                            type="radio"
                            name={`question-${question.id}`}
                            checked={selected === i}
                            onChange={() => {
                                setSelected(i);
                                setResult(null);
                            }}
                            className="accent-primary size-4 shrink-0"
                        />
                        <span className="text-muted-foreground">{LETTERS[i]}.</span>
                        <span className="min-w-0 flex-1 break-words">{option}</span>
                    </label>
                ))}
            </fieldset>

            <div className="flex flex-wrap items-center gap-4">
                <Button type="submit" variant="outline" disabled={selected === null || checking}>
                    {checking && <Loader className="animate-spin" />}
                    Cek jawaban
                </Button>
                <p role="status" className="text-sm">
                    {result === 'correct' && (
                        <span className="inline-flex items-center gap-1 font-medium">
                            <Check className="size-4" strokeWidth={1.5} aria-hidden />
                            Benar
                        </span>
                    )}
                    {result === 'wrong' && (
                        <span className="text-destructive inline-flex items-center gap-1 font-medium">
                            <X className="size-4" strokeWidth={1.5} aria-hidden />
                            Salah, coba lagi
                        </span>
                    )}
                    {result === 'error' && <span className="text-destructive">Jawaban gagal dicek. Coba lagi.</span>}
                </p>
            </div>
        </form>
    );
}
