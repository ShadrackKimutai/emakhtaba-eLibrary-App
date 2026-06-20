<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pricing_configs', function (Blueprint $table) {
            $table->id();
            $table->decimal('hour_rate', 8, 2)->default(1.00);
            $table->decimal('day_rate', 8, 2)->default(5.00);
            $table->decimal('premium_month_rate', 8, 2)->default(50.00);
            $table->timestamps();
        });

        // Seed the default pricing row
        DB::table('pricing_configs')->insert([
            'hour_rate'          => 1.00,
            'day_rate'           => 5.00,
            'premium_month_rate' => 50.00,
            'created_at'         => now(),
            'updated_at'         => now(),
        ]);
    }

    public function down(): void
    {
        Schema::dropIfExists('pricing_configs');
    }
};
