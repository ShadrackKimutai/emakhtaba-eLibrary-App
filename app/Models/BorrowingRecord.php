<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class BorrowingRecord extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'resource_id',
        'borrow_type',
        'started_at',
        'expires_at',
        'temporary_key',
        'is_returned',
        'returned_at',
    ];

    protected function casts(): array
    {
        return [
            'started_at' => 'datetime',
            'expires_at' => 'datetime',
            'returned_at' => 'datetime',
            'is_returned' => 'boolean',
        ];
    }

    // ── Relationships ────────────────────────────────────────────────────────

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function resource()
    {
        return $this->belongsTo(Resource::class);
    }

    // ── Status helpers ───────────────────────────────────────────────────────

    public function isActive(): bool
    {
        return ! $this->is_returned && $this->expires_at->isFuture();
    }

    public function isExpired(): bool
    {
        return $this->expires_at->isPast();
    }

    public function isAboutToExpire(int $thresholdMinutes = 5): bool
    {
        return $this->isActive()
            && $this->expires_at->diffInMinutes(now()) <= $thresholdMinutes;
    }

    // ── Time remaining ───────────────────────────────────────────────────────

    public function getTimeRemaining(): int
    {
        return max(0, now()->diffInSeconds($this->expires_at, false));
    }

    public function getTimeRemainingFormatted(): string
    {
        $seconds = $this->getTimeRemaining();

        $hours = intdiv($seconds, 3600);
        $minutes = intdiv($seconds % 3600, 60);
        $secs = $seconds % 60;

        return sprintf('%02d:%02d:%02d', $hours, $minutes, $secs);
    }

    // ── Actions ──────────────────────────────────────────────────────────────

    public function returnResource(): void
    {
        $this->update([
            'is_returned' => true,
            'returned_at' => now(),
        ]);
    }
}
