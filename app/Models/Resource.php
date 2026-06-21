<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;

class Resource extends Model
{
    use HasFactory;

    protected $fillable = [
        'title', 'subtitle', 'description', 'abstract',
        'authors', 'editors', 'translators',
        'edition', 'publisher', 'place_of_publication',
        'year_of_publication', 'publication_date',
        'isbn', 'issn', 'doi',
        'volume', 'issue_number', 'page_range', 'series_title',
        'keywords', 'language', 'document_type',
        'institution', 'department',
        'conference_name', 'conference_location', 'conference_date',
        'source_url', 'date_of_access', 'file_format',
        'file_path', 'obfuscated_token', 'page_count', 'file_size', 'uploaded_by',
    ];

    protected $casts = [
        'authors'          => 'array',
        'editors'          => 'array',
        'translators'      => 'array',
        'keywords'         => 'array',
        'publication_date' => 'date',
        'conference_date'  => 'date',
        'date_of_access'   => 'date',
    ];

    protected static function booted(): void
    {
        static::deleting(function (Resource $resource) {
            // Delete the original PDF
            if ($resource->file_path) {
                Storage::delete($resource->file_path);
            }

            // Delete the entire page-images directory for this resource
            Storage::disk('public')->deleteDirectory("resources/{$resource->id}");
        });
    }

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
