<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        // Admin
        User::factory()->admin()->create([
            'name'  => 'Admin',
            'email' => 'admin@emakhtaba.co.ke',
        ]);

        // Premium users (5 borrows each)
        User::factory()->premium()->count(5)->create();

        // Short-term users (2 borrows each, active lease)
        User::factory()->shortTerm()->count(5)->create();

        // One blocked user
        User::factory()->shortTerm()->blocked()->create([
            'email' => 'blocked@emakhtaba.co.ke',
        ]);
    }
}
