<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PricingConfig extends Model
{
    use HasFactory;

    protected $fillable = [
        'hour_rate',
        'day_rate',
        'premium_month_rate',
    ];

    protected function casts(): array
    {
        return [
            'hour_rate' => 'decimal:2',
            'day_rate' => 'decimal:2',
            'premium_month_rate' => 'decimal:2',
        ];
    }

    // ── Derived rates (25 % cascade discounts) ───────────────────────────────

    public function getWeekRate(): float
    {
        return round((float) $this->day_rate * 7 * 0.75, 2);
    }

    public function getMonthRate(): float
    {
        return round($this->getWeekRate() * 4 * 0.75, 2);
    }

    public function getYearRate(): float
    {
        return round($this->getMonthRate() * 12 * 0.75, 2);
    }

    public function getPremiumYearRate(): float
    {
        return round((float) $this->premium_month_rate * 12 * 0.75, 2);
    }

    // ── Price calculator ─────────────────────────────────────────────────────

    public function calculatePrice(string $borrowType): float
    {
        return match ($borrowType) {
            'hour'           => (float) $this->hour_rate,
            'day'            => (float) $this->day_rate,
            'week'           => $this->getWeekRate(),
            'month'          => $this->getMonthRate(),
            'year'           => $this->getYearRate(),
            'premium_month'  => (float) $this->premium_month_rate,
            'premium_year'   => $this->getPremiumYearRate(),
            default          => throw new \InvalidArgumentException("Unknown borrow type: {$borrowType}"),
        };
    }

    public function getAllRates(): array
    {
        return [
            'hour'          => (float) $this->hour_rate,
            'day'           => (float) $this->day_rate,
            'week'          => $this->getWeekRate(),
            'month'         => $this->getMonthRate(),
            'year'          => $this->getYearRate(),
            'premium_month' => (float) $this->premium_month_rate,
            'premium_year'  => $this->getPremiumYearRate(),
        ];
    }
}
