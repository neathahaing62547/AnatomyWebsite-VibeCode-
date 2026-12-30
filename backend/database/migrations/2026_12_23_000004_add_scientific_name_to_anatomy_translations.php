<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('anatomy_translations', function (Blueprint $table) {
            $table->string('scientific_name')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('anatomy_translations', function (Blueprint $table) {
            $table->dropColumn('scientific_name');
        });
    }
};
