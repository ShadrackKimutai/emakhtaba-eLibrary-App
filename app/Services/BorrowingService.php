<?php

namespace App\Services;

use App\Exceptions\BorrowingNotAllowedException;
use App\Exceptions\ResourceUnavailableException;
use App\Exceptions\SubscriptionExpiredException;
use App\Jobs\GenerateResourcePages;
use App\Mail\BorrowConfirmation;
use App\Mail\ResourceReturned;
use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Models\ResourcePageImage;
use App\Models\User;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class BorrowingService
{
    /**
     * Validate that a user is allowed to borrow the given resource.
     * Throws a descriptive exception if any check fails.
     */
    public function canUserBorrow(User $user, Resource $resource): void
    {
        if (! $user->isSubscriptionActive()) {
            throw new SubscriptionExpiredException('Your subscription has expired.');
        }

        if (! $user->canBorrowMore()) {
            throw new BorrowingNotAllowedException(
                "You have reached your borrowing limit of {$user->max_borrowable} resources."
            );
        }

        if ($resource->isAlreadyBorrowedByUser($user)) {
            throw new BorrowingNotAllowedException('You already have an active borrow for this resource.');
        }

        if (! $resource->isAvailableForUser($user)) {
            $activeBorrow = $resource->activeBorrows()->first();
            $expiresAt    = $activeBorrow?->expires_at?->toIso8601String();
            throw new ResourceUnavailableException(
                'This resource is currently borrowed by another user.',
                $expiresAt,
            );
        }
    }

    /**
     * Create a new borrowing record (does NOT process payment).
     */
    public function initiateBorrow(User $user, Resource $resource, string $borrowType): BorrowingRecord
    {
        $this->canUserBorrow($user, $resource);

        $expiresAt = $this->calculateExpiry($borrowType);

        $record = BorrowingRecord::create([
            'user_id'       => $user->id,
            'resource_id'   => $resource->id,
            'borrow_type'   => $borrowType,
            'started_at'    => now(),
            'expires_at'    => $expiresAt,
            'temporary_key' => $this->generateTemporaryKey(),
        ]);

        GenerateResourcePages::dispatch($resource);
        Mail::to($user)->queue(new BorrowConfirmation($record->load(['user', 'resource'])));

        return $record;
    }

    public function getActiveBorrows(User $user)
    {
        return BorrowingRecord::with('resource')
            ->where('user_id', $user->id)
            ->where('is_returned', false)
            ->where('expires_at', '>', now())
            ->get();
    }

    public function returnBorrow(BorrowingRecord $record): void
    {
        $record->loadMissing(['user', 'resource']);
        $record->returnResource();

        if ($record->user) {
            Mail::to($record->user)->queue(new ResourceReturned($record));
        }

        // Only purge pages when this was the last active borrow for the resource
        $remainingBorrows = BorrowingRecord::where('resource_id', $record->resource_id)
            ->where('is_returned', false)
            ->where('expires_at', '>', now())
            ->count();

        if ($remainingBorrows === 0) {
            $this->purgeReadingPages($record->resource_id);
        }
    }

    private function purgeReadingPages(int $resourceId): void
    {
        $pages = ResourcePageImage::where('resource_id', $resourceId)
            ->where('page_number', '>', 1)
            ->get();

        foreach ($pages as $page) {
            $path = public_path($page->image_path);
            if (file_exists($path)) {
                unlink($path);
            }
        }

        ResourcePageImage::where('resource_id', $resourceId)
            ->where('page_number', '>', 1)
            ->delete();
    }

    /**
     * Mark all expired (unreturned) borrows as returned.
     */
    public function autoReturnExpiredBorrows(): int
    {
        $expired = BorrowingRecord::where('is_returned', false)
            ->where('expires_at', '<', now())
            ->get();

        foreach ($expired as $record) {
            $record->update(['is_returned' => true, 'returned_at' => now()]);
            $this->purgeReadingPages($record->resource_id);
        }

        return $expired->count();
    }

    /**
     * Return borrows that expire within the given threshold (minutes).
     */
    public function getBorrowsAboutToExpire(int $thresholdMinutes = 5)
    {
        return BorrowingRecord::with(['user', 'resource'])
            ->where('is_returned', false)
            ->whereBetween('expires_at', [now(), now()->addMinutes($thresholdMinutes)])
            ->get();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private function calculateExpiry(string $borrowType): \Carbon\Carbon
    {
        return match ($borrowType) {
            'hour'    => now()->addHour(),
            'day'     => now()->addDay(),
            'week'    => now()->addWeek(),
            'premium' => now()->addMonth(),
            default   => throw new \InvalidArgumentException("Unknown borrow type: {$borrowType}"),
        };
    }

    private function generateTemporaryKey(): string
    {
        return hash('sha256', Str::uuid() . microtime());
    }
}
