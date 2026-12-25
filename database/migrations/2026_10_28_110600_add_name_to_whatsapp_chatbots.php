<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->string('name', 40)->nullable()->after('mode');
        });
    }

    public function down(): void
    {
        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->dropColumn('name');
        });
    }
};
