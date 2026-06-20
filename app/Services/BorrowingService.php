<?php

namespace App\Services;

use App\Exceptions\BorrowingNotAllowedException;
use App\Exceptions\ResourceUnavailableException;
use App\Exceptions\SubscriptionExpiredException;
use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Models\User;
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
            throw new ResourceUnavailableException('This resource is currently borrowed by another user.');
        }
    }

    /**
     * Create a new borrowing record (does NOT process payment).
     */
    public function initiateBorrow(User $user, Resource $resource, string $borrowType): BorrowingRecord
    {
        $this->canUserBorrow($user, $resource);

        $expiresAt = $this->calculateExpiry($borrowType);

        return BorrowingRecord::create([
            'user_id'       => $user->id,
            'resource_id'   => $resource->id,
            'borrow_type'   => $borrowType,
            'started_at'    => now(),
            'expires_at'    => $expiresAt,
            'temporary_key' => $this->generateTemporaryKey(),
        ]);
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
        $record->returnResource();
    }

    /**
     * Mark all expired (unreturned) borrows as returned.
     */
    public function autoReturnExpiredBorrows(): int
    {
        return BorrowingRecord::where('is_returned', false)
            ->where('expires_at', '<', now())
            ->update([
                'is_returned' => true,
                'returned_at' => now(),
            ]);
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
