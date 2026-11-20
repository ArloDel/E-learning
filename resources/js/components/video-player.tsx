import { cn } from '@/lib/utils';
import { VideoOff } from 'lucide-react';
import { useState } from 'react';

/**
 * Native <video> pointed at the authorized stream route. The server answers
 * Range requests, so seeking works without loading the whole file.
 */
export function VideoPlayer({ lessonId, className, autoPlay = false }: { lessonId: number; className?: string; autoPlay?: boolean }) {
    const [error, setError] = useState(false);

    if (error) {
        return <VideoPlaceholder className={className} message="Video tidak dapat diputar." />;
    }

    return (
        <video
            key={lessonId}
            src={route('lessons.video', lessonId)}
            controls
            autoPlay={autoPlay}
            preload="metadata"
            playsInline
            controlsList="nodownload"
            onError={() => setError(true)}
            className={cn('aspect-video w-full rounded-lg bg-black', className)}
        />
    );
}

export function VideoPlaceholder({ message, className }: { message: string; className?: string }) {
    return (
        <div
            className={cn(
                'bg-muted text-muted-foreground flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg text-sm',
                className,
            )}
        >
            <VideoOff className="size-5" strokeWidth={1.5} aria-hidden />
            {message}
        </div>
    );
}
