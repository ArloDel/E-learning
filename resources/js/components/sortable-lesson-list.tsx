import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { formatDuration, lessonNumber } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type Lesson } from '@/types';
import {
    closestCenter,
    DndContext,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    type Announcements,
    type DragEndEvent,
} from '@dnd-kit/core';
import { restrictToVerticalAxis } from '@dnd-kit/modifiers';
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Link } from '@inertiajs/react';
import { ArrowDown, ArrowUp, GripVertical, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';

interface Props {
    lessons: Lesson[];
    /** Called with the full new order; the parent persists it. */
    onReorder: (next: Lesson[]) => void;
    onDelete: (lesson: Lesson) => void;
    disabled?: boolean;
}

/**
 * Lesson rows that can be reordered by drag (pointer or keyboard on the handle)
 * or by the ↑/↓ buttons, which are the only option on small screens.
 */
export function SortableLessonList({ lessons, onReorder, onDelete, disabled = false }: Props) {
    const [announcement, setAnnouncement] = useState('');
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
        useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
    );

    const titleOf = (id: string | number) => lessons.find((l) => l.id === Number(id))?.title ?? '';
    const indexOf = (id: string | number) => lessons.findIndex((l) => l.id === Number(id)) + 1;

    const announcements: Announcements = {
        onDragStart: ({ active }) => `Mengambil lesson ${titleOf(active.id)}.`,
        onDragOver: ({ active, over }) => (over ? `Lesson ${titleOf(active.id)} di atas posisi ${indexOf(over.id)}.` : undefined),
        onDragEnd: ({ active, over }) => (over ? `Lesson ${titleOf(active.id)} dipindah ke posisi ${indexOf(over.id)}.` : undefined),
        onDragCancel: ({ active }) => `Batal memindah lesson ${titleOf(active.id)}.`,
    };

    const move = (from: number, to: number) => {
        if (to < 0 || to >= lessons.length || from === to) return;
        onReorder(arrayMove(lessons, from, to));
        setAnnouncement(`Lesson ${lessons[from].title} dipindah ke posisi ${to + 1}.`);
    };

    const handleDragEnd = ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        move(
            lessons.findIndex((l) => l.id === active.id),
            lessons.findIndex((l) => l.id === over.id),
        );
    };

    return (
        <>
            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                modifiers={[restrictToVerticalAxis]}
                onDragEnd={handleDragEnd}
                accessibility={{
                    announcements,
                    screenReaderInstructions: {
                        draggable:
                            'Tekan spasi untuk mengambil lesson, panah atas/bawah untuk memindah, spasi lagi untuk meletakkan, Escape untuk batal.',
                    },
                }}
            >
                <SortableContext items={lessons.map((l) => l.id)} strategy={verticalListSortingStrategy}>
                    <ol className="divide-border border-border divide-y border-y">
                        {lessons.map((lesson, index) => (
                            <SortableRow
                                key={lesson.id}
                                lesson={lesson}
                                number={index + 1}
                                isFirst={index === 0}
                                isLast={index === lessons.length - 1}
                                disabled={disabled}
                                onUp={() => move(index, index - 1)}
                                onDown={() => move(index, index + 1)}
                                onDelete={() => onDelete(lesson)}
                            />
                        ))}
                    </ol>
                </SortableContext>
            </DndContext>
            <p className="sr-only" aria-live="polite">
                {announcement}
            </p>
        </>
    );
}

interface RowProps {
    lesson: Lesson;
    number: number;
    isFirst: boolean;
    isLast: boolean;
    disabled: boolean;
    onUp: () => void;
    onDown: () => void;
    onDelete: () => void;
}

function SortableRow({ lesson, number, isFirst, isLast, disabled, onUp, onDown, onDelete }: RowProps) {
    const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
        id: lesson.id,
        disabled,
    });

    return (
        <li
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={cn('bg-background flex items-center gap-2 py-2 md:gap-4', isDragging && 'relative z-10 opacity-80')}
        >
            <button
                ref={setActivatorNodeRef}
                type="button"
                className="text-muted-foreground hover:text-foreground focus-visible:ring-ring hidden size-8 cursor-grab touch-none items-center justify-center rounded-md focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing md:flex"
                aria-label={`Pindahkan ${lesson.title}`}
                {...attributes}
                {...listeners}
            >
                <GripVertical className="size-4" strokeWidth={1.5} />
            </button>

            <span className="text-muted-foreground w-6 shrink-0 text-sm tabular-nums">{lessonNumber(number)}</span>

            <Link
                href={route('admin.lessons.edit', lesson.id)}
                className="flex min-w-0 flex-1 flex-col gap-1 py-1 md:flex-row md:items-center md:gap-4"
            >
                <span className="truncate text-sm font-medium hover:underline">{lesson.title}</span>
                <span className="flex items-center gap-2 md:ml-auto">
                    {lesson.type === 'quiz' ? (
                        <span className="text-muted-foreground text-xs tabular-nums">Soal · {lesson.questions_count}</span>
                    ) : (
                        <StatusBadge status={lesson.video?.status ?? 'none'} />
                    )}
                    {lesson.video?.status === 'ready' && lesson.video.duration_seconds ? (
                        <span className="text-muted-foreground text-xs tabular-nums">{formatDuration(lesson.video.duration_seconds)}</span>
                    ) : null}
                </span>
            </Link>

            <div className="flex shrink-0 items-center">
                <Button variant="ghost" size="icon" onClick={onUp} disabled={disabled || isFirst} aria-label={`Naikkan ${lesson.title}`}>
                    <ArrowUp strokeWidth={1.5} />
                </Button>
                <Button variant="ghost" size="icon" onClick={onDown} disabled={disabled || isLast} aria-label={`Turunkan ${lesson.title}`}>
                    <ArrowDown strokeWidth={1.5} />
                </Button>
                <Button variant="ghost" asChild className="hidden md:inline-flex">
                    <Link href={route('admin.lessons.edit', lesson.id)}>Edit</Link>
                </Button>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" aria-label={`Aksi untuk ${lesson.title}`}>
                            <MoreHorizontal strokeWidth={1.5} />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                            <Link href={route('admin.lessons.edit', lesson.id)}>{lesson.type === 'quiz' ? 'Edit & soal' : 'Edit & video'}</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={onDelete}>
                            Hapus lesson
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        </li>
    );
}
