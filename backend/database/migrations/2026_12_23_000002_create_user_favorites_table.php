<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('user_favorites', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('kind', 24);
            $table->string('item_key', 160);
            $table->timestamps();
            $table->unique(['user_id', 'kind', 'item_key']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('user_favorites');
    }
};
