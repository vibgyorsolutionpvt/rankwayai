<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->string('catalog_base_url', 255)->nullable()->after('rules');
            $table->text('catalog_api_key')->nullable()->after('catalog_base_url');
        });
    }

    public function down(): void
    {
        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->dropColumn(['catalog_base_url', 'catalog_api_key']);
        });
    }
};
