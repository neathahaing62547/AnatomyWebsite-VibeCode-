<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anatomy_reference_images', function (Blueprint $table) {
            $table->id();
            $table->string('image_id')->unique();
            $table->string('system_slug')->index();
            $table->string('title');
            $table->string('view')->nullable();
            $table->string('image_path');
            $table->string('source_website')->default('Mint');
            $table->string('source_url')->nullable();
            $table->string('attribution')->nullable();
            $table->string('license')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('anatomy_reference_images');
    }
};
