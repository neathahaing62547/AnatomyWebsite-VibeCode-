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
        Schema::create('anatomy_translations', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('structure_id');
            $table->string('locale', 5);
            $table->string('name');
            $table->text('description')->nullable();
            $table->text('function')->nullable();
            $table->text('location')->nullable();
            $table->text('educational_notes')->nullable();
            $table->timestamps();
            $table->foreign('structure_id')->references('id')->on('anatomy_structures')->cascadeOnDelete();
            $table->unique(['structure_id', 'locale']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('anatomy_translations');
    }
};
