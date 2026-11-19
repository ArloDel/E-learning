import { cn } from '@/lib/utils';
import { type ReactNode } from 'react';

/**
 * Page container with the design-system gutter (16 / 24 / 32px) and section gap (32px).
 */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
    return <div className={cn('mx-auto flex w-full max-w-5xl flex-col gap-8 p-4 md:p-6 lg:p-8', className)}>{children}</div>;
}

export function PageHeader({ title, meta, action }: { title: string; meta?: ReactNode; action?: ReactNode }) {
    return (
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-semibold tracking-tight">
                {title}
                {meta !== undefined && <span className="text-muted-foreground font-normal tabular-nums"> · {meta}</span>}
            </h1>
            {action}
        </div>
    );
}
