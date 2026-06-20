<?php

namespace Database\Seeders;

use App\Models\BorrowingRecord;
use App\Models\Resource;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class BorrowingRecordSeeder extends Seeder
{
    public function run(): void
    {
        $premiumUsers   = User::where('user_type', 'premium')->where('is_admin', false)->get();
        $shortTermUsers = User::where('user_type', 'short_term')->where('account_blocked', false)->get();
        $resources      = Resource::all();

        // Give each premium user 2 active borrows
        foreach ($premiumUsers as $user) {
            $resources->random(2)->each(function (Resource $resource) use ($user) {
                BorrowingRecord::create([
                    'user_id'       => $user->id,
                    'resource_id'   => $resource->id,
                    'borrow_type'   => 'premium',
                    'started_at'    => now()->subHours(3),
                    'expires_at'    => now()->addDays(25),
                    'temporary_key' => Str::random(40),
                    'is_returned'   => false,
                ]);
            });
        }

        // Give each short-term user 1 active borrow
        foreach ($shortTermUsers as $user) {
            $resource = $resources->random();
            BorrowingRecord::firstOrCreate(
                ['user_id' => $user->id, 'resource_id' => $resource->id],
                [
                    'borrow_type'   => 'day',
                    'started_at'    => now()->subHours(1),
                    'expires_at'    => now()->addHours(23),
                    'temporary_key' => Str::random(40),
                    'is_returned'   => false,
                ]
            );
        }

        // A handful of returned/expired records for history
        BorrowingRecord::factory()->returned()->count(8)->create();
        BorrowingRecord::factory()->expired()->count(4)->create();
    }
}
