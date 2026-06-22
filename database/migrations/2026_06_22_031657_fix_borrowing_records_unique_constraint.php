<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // Drop the blanket unique constraint that prevents re-borrowing after return
        Schema::table('borrowing_records', function (Blueprint $table) {
            $table->dropUnique('borrowing_records_user_id_resource_id_unique');
        });

        // Partial index: only one active (unreturned) borrow per user per resource
        DB::statement('CREATE UNIQUE INDEX borrowing_records_active_unique ON borrowing_records (user_id, resource_id) WHERE is_returned = false');
    }

    public function down(): void
    {
        DB::statement('DROP INDEX IF EXISTS borrowing_records_active_unique');

        Schema::table('borrowing_records', function (Blueprint $table) {
            $table->unique(['user_id', 'resource_id']);
        });
    }
};
