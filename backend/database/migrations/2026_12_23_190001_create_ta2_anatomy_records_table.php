<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('ta2_anatomy_records', function (Blueprint $table) {
            $table->string('ta2_id', 32)->primary();
            $table->text('english_name');
            $table->text('latin_name')->nullable();
            $table->text('french_name')->nullable();
            $table->text('spanish_name')->nullable();
            $table->text('portuguese_name')->nullable();
            $table->text('italian_name')->nullable();
            $table->text('parsi_name')->nullable();
            $table->json('translations')->nullable();
            $table->string('parent_ta2_id', 32)->nullable();
            $table->string('category')->nullable();
            $table->string('system')->nullable();
            $table->string('blender_object_name')->nullable();
            $table->string('glb_model_path')->nullable();
            $table->string('match_status', 40)->default('unmatched');
            $table->json('match_metadata')->nullable();
            $table->timestamps();
            $table->foreign('parent_ta2_id')->references('ta2_id')->on('ta2_anatomy_records')->nullOnDelete();
            $table->index(['match_status', 'system']);
            $table->index(['english_name', 'latin_name']);
            $table->index('blender_object_name');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('ta2_anatomy_records');
    }
};
