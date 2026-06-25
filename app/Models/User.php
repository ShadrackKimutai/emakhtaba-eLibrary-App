<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Cashier\Billable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use Billable, HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'user_type',
        'is_active',
        'is_admin',
        'account_blocked',
        'block_reason',
        'max_borrowable',
        'subscription_start_at',
        'subscription_end_at',
        'temporary_key',
        'temporary_key_expires_at',
    ];

    protected $hidden = [
        'password',
        'remember_token',
        'temporary_key',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'is_admin' => 'boolean',
            'account_blocked' => 'boolean',
            'subscription_start_at' => 'datetime',
            'subscription_end_at' => 'datetime',
            'temporary_key_expires_at' => 'datetime',
        ];
    }

    // ── Relationships ────────────────────────────────────────────────────────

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

    // ── Type helpers ─────────────────────────────────────────────────────────

    public function isPremium(): bool
    {
        return $this->user_type === 'premium';
    }

    public function isShortTerm(): bool
    {
        return $this->user_type === 'short_term';
    }

    // ── Subscription state ───────────────────────────────────────────────────

    public function isSubscriptionActive(): bool
    {
        if ($this->account_blocked) {
            return false;
        }

        // Premium access is granted via user_type (Stripe subscription is supplementary)
        if ($this->isPremium()) {
            return true;
        }

        // Short-term users pay per borrow — no subscription to check
        return true;
    }

    public function getSubscriptionTimeRemaining(): int
    {
        if ($this->isPremium()) {
            $subscription = $this->subscription('default');
            return $subscription ? max(0, now()->diffInSeconds($subscription->ends_at, false)) : 0;
        }

        if ($this->temporary_key_expires_at) {
            return max(0, now()->diffInSeconds($this->temporary_key_expires_at, false));
        }

        return 0;
    }

    // ── Borrowing limits ─────────────────────────────────────────────────────

    public function canBorrowMore(): bool
    {
        return $this->getActiveBorrowCount() < $this->max_borrowable;
    }

    public function getActiveBorrowCount(): int
    {
        return $this->activeBorrows()->count();
    }

    public function getAvailableBorrowSlots(): int
    {
        return max(0, $this->max_borrowable - $this->getActiveBorrowCount());
    }

    // ── Account management ───────────────────────────────────────────────────

    public function blockAccount(string $reason): void
    {
        $this->update([
            'account_blocked' => true,
            'block_reason' => $reason,
            'is_active' => false,
        ]);
    }

    public function unblockAccount(): void
    {
        $this->update([
            'account_blocked' => false,
            'block_reason' => null,
            'is_active' => true,
        ]);
    }
}
