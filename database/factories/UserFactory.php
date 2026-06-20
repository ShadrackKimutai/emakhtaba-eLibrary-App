<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        return [
            'name'               => fake()->name(),
            'email'              => fake()->unique()->safeEmail(),
            'email_verified_at'  => now(),
            'password'           => static::$password ??= Hash::make('password'),
            'user_type'          => 'short_term',
            'is_active'          => true,
            'is_admin'           => false,
            'account_blocked'    => false,
            'max_borrowable'     => 2,
            'remember_token'     => Str::random(10),
        ];
    }

    public function premium(): static
    {
        return $this->state(fn() => [
            'user_type'             => 'premium',
            'max_borrowable'        => 5,
            'subscription_start_at' => now()->subDays(5),
            'subscription_end_at'   => now()->addDays(25),
        ]);
    }

    public function shortTerm(): static
    {
        return $this->state(fn() => [
            'user_type'                  => 'short_term',
            'max_borrowable'             => 2,
            'temporary_key'              => Str::random(32),
            'temporary_key_expires_at'   => now()->addDays(3),
        ]);
    }

    public function admin(): static
    {
        return $this->state(fn() => [
            'is_admin'    => true,
            'is_active'   => true,
            'user_type'   => 'premium',
            'max_borrowable' => 5,
        ]);
    }

    public function blocked(): static
    {
        return $this->state(fn() => [
            'account_blocked' => true,
            'block_reason'    => 'Violated terms of service',
            'is_active'       => false,
        ]);
    }

    public function unverified(): static
    {
        return $this->state(fn() => [
            'email_verified_at' => null,
        ]);
    }
}
