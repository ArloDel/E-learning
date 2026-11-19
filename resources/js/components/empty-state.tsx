import { type ReactNode } from 'react';

/**
 * Text + at most one action. No illustration.
 */
export function EmptyState({ title, action }: { title: string; action?: ReactNode }) {
    return (
        <div className="flex flex-col items-start gap-4 py-16">
            <p className="text-muted-foreground text-sm">{title}</p>
            {action}
        </div>
    );
}
