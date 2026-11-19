<?php

namespace App\Models;

use App\Enums\VideoStatus;
use Database\Factories\LessonVideoFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;

class LessonVideo extends Model
{
    /** @use HasFactory<LessonVideoFactory> */
    use HasFactory;

    /**
     * Uploads still "uploading" after this many minutes are considered failed.
     */
    public const STALE_AFTER_MINUTES = 30;

    protected $fillable = [
        'status',
        'disk',
        'path',
        'original_name',
        'mime_type',
        'size_bytes',
        'duration_seconds',
        'error_message',
    ];

    /**
     * Storage location is never sent to the browser.
     *
     * @var list<string>
     */
    protected $hidden = [
        'disk',
        'path',
    ];

    protected function casts(): array
    {
        return [
            'status' => VideoStatus::class,
            'size_bytes' => 'integer',
            'duration_seconds' => 'integer',
        ];
    }

    protected static function booted(): void
    {
        static::deleted(function (LessonVideo $video) {
            $video->deleteFile();
        });
    }

    public function isReady(): bool
    {
        return $this->status === VideoStatus::Ready && $this->path !== null;
    }

    public function deleteFile(?string $path = null): void
    {
        $path ??= $this->path;

        if ($path && Storage::disk($this->disk)->exists($path)) {
            Storage::disk($this->disk)->delete($path);
        }
    }

    public function markFailed(string $message): void
    {
        $this->update(['status' => VideoStatus::Failed, 'error_message' => $message]);
    }

    /**
     * Mark uploads that never finished as failed. Called by the scheduler
     * and lazily before admin pages read video status (no queue worker needed).
     */
    public static function expireStale(): int
    {
        return static::stale()->update([
            'status' => VideoStatus::Failed,
            'error_message' => 'Upload terputus. Silakan unggah ulang.',
            'updated_at' => now(),
        ]);
    }

    /**
     * @param  Builder<LessonVideo>  $query
     */
    public function scopeStale(Builder $query): void
    {
        $query->where('status', VideoStatus::Uploading)
            ->where('updated_at', '<', now()->subMinutes(self::STALE_AFTER_MINUTES));
    }

    /**
     * @return BelongsTo<Lesson, $this>
     */
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }
}
