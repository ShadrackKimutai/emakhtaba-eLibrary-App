<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('borrowing_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->foreignId('resource_id')->constrained()->cascadeOnDelete();
            $table->enum('borrow_type', ['premium', 'hour', 'day', 'week']);
            $table->timestamp('started_at');
            $table->timestamp('expires_at');
            $table->string('temporary_key')->unique();
            $table->boolean('is_returned')->default(false);
            $table->timestamp('returned_at')->nullable();
            $table->timestamps();

            // A user can only have one active borrow per resource
            $table->unique(['user_id', 'resource_id']);

            $table->index(['user_id', 'is_returned']);
            $table->index(['resource_id', 'is_returned']);
            $table->index('expires_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('borrowing_records');
    }
};
