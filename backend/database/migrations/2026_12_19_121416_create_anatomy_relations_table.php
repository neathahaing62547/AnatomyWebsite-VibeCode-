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
        Schema::create('anatomy_relations', function (Blueprint $table) {
            $table->uuid('structure_id');
            $table->uuid('related_structure_id');
            $table->string('relationship_type')->default('related');
            $table->timestamps();
            $table->primary(['structure_id', 'related_structure_id']);
            $table->foreign('structure_id')->references('id')->on('anatomy_structures')->cascadeOnDelete();
            $table->foreign('related_structure_id')->references('id')->on('anatomy_structures')->cascadeOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('anatomy_relations');
    }
};
