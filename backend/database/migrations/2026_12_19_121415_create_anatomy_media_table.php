<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('anatomy_media', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('structure_id');
            $table->string('type')->default('image');
            $table->string('url');
            $table->string('license')->nullable();
            $table->string('attribution')->nullable();
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
            $table->foreign('structure_id')->references('id')->on('anatomy_structures')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('anatomy_media');
    }
};
