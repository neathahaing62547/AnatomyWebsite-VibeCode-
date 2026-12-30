<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('anatomy_structures', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('system_id');
            $table->uuid('parent_id')->nullable();
            $table->string('slug')->unique();
            $table->string('object_id')->unique();
            $table->string('scientific_name')->nullable();
            $table->string('structure_type')->default('organ');
            $table->boolean('is_visible')->default(true);
            $table->unsignedInteger('exploded_y')->default(0);
            $table->timestamps();
            $table->foreign('system_id')->references('id')->on('anatomy_systems')->cascadeOnDelete();
            $table->foreign('parent_id')->references('id')->on('anatomy_structures')->nullOnDelete();
            $table->index(['system_id', 'parent_id']);
        });
    }
    public function down(): void
    {
        Schema::dropIfExists('anatomy_structures');
    }
};
