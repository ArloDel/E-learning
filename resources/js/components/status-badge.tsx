import { cn } from '@/lib/utils';
import { type CourseStatus, type VideoStatus } from '@/types';
import { Check, Globe, Loader, PenLine, VideoOff, X, type LucideIcon } from 'lucide-react';

type Status = CourseStatus | VideoStatus | 'none';

/**
 * Monochrome status badge: state is told by fill style + icon + text, never by hue alone.
 * Red is reserved for "failed".
 */
const config: Record<Status, { label: string; icon: LucideIcon; className: string; spin?: boolean }> = {
    published: { label: 'Published', icon: Globe, className: 'bg-primary text-primary-foreground border-primary' },
    draft: { label: 'Draft', icon: PenLine, className: 'border-border text-foreground' },
    ready: { label: 'Ready', icon: Check, className: 'bg-primary text-primary-foreground border-primary' },
    uploading: { label: 'Uploading', icon: Loader, className: 'border-dashed border-foreground/40 text-foreground', spin: true },
    failed: { label: 'Failed', icon: X, className: 'border-destructive text-destructive' },
    none: { label: 'Tanpa video', icon: VideoOff, className: 'border-transparent px-0 text-muted-foreground' },
};

export function StatusBadge({ status, className }: { status: Status; className?: string }) {
    const { label, icon: Icon, className: variant, spin } = config[status];

    return (
        <span className={cn('inline-flex h-6 items-center gap-1 rounded-sm border px-2 text-xs font-medium whitespace-nowrap', variant, className)}>
            <Icon className={cn('size-3.5', spin && 'animate-spin')} strokeWidth={1.5} aria-hidden />
            {label}
        </span>
    );
}
