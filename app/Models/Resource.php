<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Resource extends Model
{
    use HasFactory;

    protected $fillable = [
        'title',
        'description',
        'file_path',
        'obfuscated_token',
        'page_count',
        'file_size',
        'uploaded_by',
    ];

    // ── Relationships ────────────────────────────────────────────────────────

    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    public function pageImages()
    {
        return $this->hasMany(ResourcePageImage::class)->orderBy('page_number');
    }

    public function borrowingRecords()
    {
        return $this->hasMany(BorrowingRecord::class);
    }

    public function activeBorrows()
    {
        return $this->hasMany(BorrowingRecord::class)
            ->where('is_returned', false)
            ->where('expires_at', '>', now());
    }

    // ── Availability ─────────────────────────────────────────────────────────

    public function isAvailable(): bool
    {
        return $this->activeBorrows()->doesntExist();
    }

    public function getActiveBorrowCount(): int
    {
        return $this->activeBorrows()->count();
    }

    public function isAvailableForUser(User $user): bool
    {
        // Premium users can always borrow (even if others have it)
        if ($user->isPremium()) {
            return true;
        }

        return $this->isAvailable();
    }

    public function isAlreadyBorrowedByUser(User $user): bool
    {
        return $this->borrowingRecords()
            ->where('user_id', $user->id)
            ->where('is_returned', false)
            ->where('expires_at', '>', now())
            ->exists();
    }

    public function getPreviewPages(): array
    {
        return $this->pageImages()->take(3)->get()->toArray();
    }
}
