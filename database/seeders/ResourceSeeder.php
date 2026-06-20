<?php

namespace Database\Seeders;

use App\Models\Resource;
use App\Models\User;
use Illuminate\Database\Seeder;

class ResourceSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', 'admin@emakhtaba.co.ke')->first();

        Resource::factory()->count(15)->create([
            'uploaded_by' => $admin?->id,
        ]);
    }
}
