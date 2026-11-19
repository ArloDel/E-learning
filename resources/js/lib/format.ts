const rtf = new Intl.RelativeTimeFormat('id', { numeric: 'auto' });

const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 60 * 60 * 24 * 365],
    ['month', 60 * 60 * 24 * 30],
    ['week', 60 * 60 * 24 * 7],
    ['day', 60 * 60 * 24],
    ['hour', 60 * 60],
    ['minute', 60],
];

/** "2 jam yang lalu", "kemarin", ... */
export function relativeTime(iso: string): string {
    const seconds = (new Date(iso).getTime() - Date.now()) / 1000;

    for (const [unit, size] of units) {
        if (Math.abs(seconds) >= size) {
            return rtf.format(Math.round(seconds / size), unit);
        }
    }

    return 'baru saja';
}

/** 312 -> "05:12", 4320 -> "1:12:00" */
export function formatDuration(totalSeconds: number | null | undefined): string {
    if (!totalSeconds && totalSeconds !== 0) return '';
    const h = Math.floor(totalSeconds / 3600);
    const m = Math.floor((totalSeconds % 3600) / 60);
    const s = Math.floor(totalSeconds % 60);
    const pad = (n: number) => String(n).padStart(2, '0');

    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** 220200960 -> "210 MB" */
export function formatBytes(bytes: number): string {
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    if (bytes < 1024 * 1024 * 1024) return `${Math.round(bytes / (1024 * 1024))} MB`;

    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

/** Two-digit lesson number: 1 -> "01" */
export function lessonNumber(position: number): string {
    return String(position).padStart(2, '0');
}
