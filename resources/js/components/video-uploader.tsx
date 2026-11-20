import { StatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { VideoPlayer } from '@/components/video-player';
import { formatBytes, formatDuration } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type LessonVideo } from '@/types';
import { router } from '@inertiajs/react';
import axios, { isAxiosError } from 'axios';
import { Upload } from 'lucide-react';
import { useEffect, useRef, useState, type DragEvent } from 'react';

type Video = LessonVideo & { size_bytes: number | null };

interface Props {
    lessonId: number;
    video: Video | null;
    maxMb: number;
    mimetypes: string[];
}

type LocalUpload = {
    name: string;
    loaded: number;
    total: number;
    controller: AbortController;
    videoId: number | null;
};

const http = axios.create({ headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });

/** Read duration from the file's metadata in the browser (no FFmpeg on the server). */
function readDuration(file: File): Promise<number | null> {
    return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const el = document.createElement('video');
        const done = (value: number | null) => {
            URL.revokeObjectURL(url);
            resolve(value);
        };
        const timer = setTimeout(() => done(null), 5000);
        el.preload = 'metadata';
        el.onloadedmetadata = () => {
            clearTimeout(timer);
            done(Number.isFinite(el.duration) ? Math.round(el.duration) : null);
        };
        el.onerror = () => {
            clearTimeout(timer);
            done(null);
        };
        el.src = url;
    });
}

function errorMessage(error: unknown, fallback: string): string {
    if (isAxiosError(error)) {
        const data = error.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
        const firstError = data?.errors ? Object.values(data.errors)[0]?.[0] : undefined;
        if (error.response?.status === 413) return 'File terlalu besar untuk diterima server (cek post_max_size di php.ini).';
        return firstError ?? data?.message ?? fallback;
    }
    return fallback;
}

export function VideoUploader({ lessonId, video, maxMb, mimetypes }: Props) {
    const [upload, setUpload] = useState<LocalUpload | null>(null);
    const [clientError, setClientError] = useState<string | null>(null);
    const [dragOver, setDragOver] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const uploading = upload !== null;

    // Warn before leaving the page mid-upload.
    useEffect(() => {
        if (!uploading) return;
        const handler = (e: BeforeUnloadEvent) => e.preventDefault();
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [uploading]);

    const refresh = () => router.reload({ only: ['lesson'] });

    const start = async (file: File) => {
        setClientError(null);

        if (!mimetypes.includes(file.type)) {
            setClientError('Video harus berformat MP4 atau WebM.');
            return;
        }
        if (file.size > maxMb * 1024 * 1024) {
            setClientError(`Ukuran video maksimal ${maxMb} MB (file ini ${formatBytes(file.size)}).`);
            return;
        }

        const controller = new AbortController();
        setUpload({ name: file.name, loaded: 0, total: file.size, controller, videoId: null });

        let videoId: number | null = null;
        try {
            const duration = await readDuration(file);

            // Step 1: register the upload -> status "uploading" is visible immediately.
            const init = await http.post<{ id: number }>(
                route('admin.videos.init', lessonId),
                { original_name: file.name, size_bytes: file.size, duration_seconds: duration },
                { signal: controller.signal },
            );
            videoId = init.data.id;
            setUpload((u) => (u ? { ...u, videoId } : u));

            // Step 2: send the file with progress.
            const form = new FormData();
            form.append('video', file);
            await http.post(route('admin.videos.upload', videoId), form, {
                signal: controller.signal,
                onUploadProgress: (e) => setUpload((u) => (u ? { ...u, loaded: e.loaded, total: e.total ?? u.total } : u)),
            });
        } catch (error) {
            if (axios.isCancel(error)) {
                if (videoId) await http.post(route('admin.videos.fail', videoId), { reason: 'Upload dibatalkan.' }).catch(() => {});
            } else if (videoId && !(isAxiosError(error) && error.response)) {
                // Network drop: the server never answered, so record the failure ourselves.
                await http.post(route('admin.videos.fail', videoId), { reason: 'Koneksi terputus saat upload.' }).catch(() => {});
            } else if (!videoId) {
                setClientError(errorMessage(error, 'Upload gagal dimulai.'));
            }
        } finally {
            setUpload(null);
            if (inputRef.current) inputRef.current.value = '';
            refresh();
        }
    };

    const pick = () => inputRef.current?.click();

    const onDrop = (e: DragEvent) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files[0];
        if (file && !uploading) start(file);
    };

    const remove = () =>
        router.delete(route('admin.videos.destroy', lessonId), {
            preserveScroll: true,
            onStart: () => setDeleting(true),
            onFinish: () => setDeleting(false),
        });

    const status = uploading ? 'uploading' : (video?.status ?? 'none');
    const percent = upload ? Math.min(100, Math.round((upload.loaded / Math.max(upload.total, 1)) * 100)) : 0;

    const fileInput = (
        <input
            ref={inputRef}
            type="file"
            accept={mimetypes.join(',')}
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) start(file);
            }}
        />
    );

    return (
        <section className="flex flex-col gap-4" aria-labelledby="video-heading">
            <div className="flex items-center justify-between gap-4">
                <h2 id="video-heading" className="text-base font-semibold">
                    Video
                </h2>
                <StatusBadge status={status} />
            </div>
            {fileInput}

            {uploading ? (
                <div className="flex flex-col gap-2">
                    <div className="bg-muted flex aspect-video items-center justify-center rounded-lg border border-dashed p-6">
                        <p className="max-w-full truncate font-mono text-sm">{upload.name}</p>
                    </div>
                    <Progress value={percent} aria-label="Progres upload" />
                    <div className="flex items-center justify-between gap-4 text-xs">
                        <span className="text-muted-foreground tabular-nums" aria-live="polite">
                            {percent}% · {formatBytes(upload.loaded)} / {formatBytes(upload.total)}
                        </span>
                        <Button variant="ghost" size="sm" onClick={() => upload.controller.abort()}>
                            Batal
                        </Button>
                    </div>
                </div>
            ) : video?.status === 'ready' ? (
                <div className="flex flex-col gap-2">
                    <VideoPlayer lessonId={lessonId} />
                    <p className="text-muted-foreground flex flex-wrap gap-x-2 text-xs tabular-nums">
                        <span className="font-mono">{video.original_name}</span>
                        {video.size_bytes ? <span>· {formatBytes(video.size_bytes)}</span> : null}
                        {video.duration_seconds ? <span>· {formatDuration(video.duration_seconds)}</span> : null}
                    </p>
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={pick}>
                            Ganti video
                        </Button>
                        <Button variant="ghost" onClick={remove} disabled={deleting}>
                            Hapus video
                        </Button>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    <button
                        type="button"
                        onClick={pick}
                        onDragOver={(e) => {
                            e.preventDefault();
                            setDragOver(true);
                        }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={onDrop}
                        className={cn(
                            'border-border text-muted-foreground hover:bg-muted focus-visible:ring-ring flex aspect-video flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center text-sm transition-colors focus-visible:ring-2 focus-visible:outline-none',
                            dragOver && 'bg-muted border-foreground',
                        )}
                    >
                        <Upload className="text-foreground size-5" strokeWidth={1.5} aria-hidden />
                        <span>
                            Tarik file ke sini atau <span className="text-foreground underline underline-offset-4">pilih file</span>
                        </span>
                        <span className="text-xs">MP4 atau WebM, maks {maxMb} MB</span>
                    </button>

                    {video?.status === 'failed' && (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-destructive text-sm" role="alert">
                                {video.error_message ?? 'Upload gagal.'}
                            </p>
                            <Button variant="outline" size="sm" onClick={pick}>
                                Coba lagi
                            </Button>
                        </div>
                    )}
                    {video?.status === 'uploading' && (
                        <p className="text-muted-foreground text-sm">
                            Upload <span className="font-mono">{video.original_name}</span> sedang berjalan dari tab lain atau terputus. Upload yang
                            macet lebih dari 30 menit otomatis ditandai gagal; Anda bisa mengunggah ulang sekarang.
                        </p>
                    )}
                    {clientError && (
                        <p className="text-destructive text-sm" role="alert">
                            {clientError}
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}
