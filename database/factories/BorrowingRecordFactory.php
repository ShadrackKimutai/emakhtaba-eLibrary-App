<?php

namespace Database\Factories;

use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<BorrowingRecord>
 */
class BorrowingRecordFactory extends Factory
{
    public function definition(): array
    {
        $started = now()->subHours(fake()->numberBetween(1, 12));

        return [
            'user_id'       => User::factory(),
            'resource_id'   => Resource::factory(),
            'borrow_type'   => fake()->randomElement(['premium', 'hour', 'day', 'week']),
            'started_at'    => $started,
            'expires_at'    => $started->copy()->addHours(fake()->numberBetween(1, 168)),
            'temporary_key' => Str::random(40),
            'is_returned'   => false,
            'returned_at'   => null,
        ];
    }

    public function returned(): static
    {
        return $this->state(function (array $attributes) {
            $returnedAt = fake()->dateTimeBetween($attributes['started_at'], 'now');
            return [
                'is_returned' => true,
                'returned_at' => $returnedAt,
                'expires_at'  => $returnedAt,
            ];
        });
    }

    public function expired(): static
    {
        return $this->state(fn() => [
            'started_at' => now()->subDays(3),
            'expires_at' => now()->subDays(2),
            'is_returned' => false,
        ]);
    }
}
