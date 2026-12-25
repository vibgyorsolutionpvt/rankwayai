<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->string('public_key', 64)->nullable()->unique()->after('workspace_id');
        });

        Schema::table('whatsapp_conversations', function (Blueprint $table) {
            $table->string('channel', 16)->default('whatsapp')->after('phone');
            $table->index(['workspace_id', 'channel', 'external_conversation_id'], 'wa_conversations_web_session');
        });
    }

    public function down(): void
    {
        Schema::table('whatsapp_conversations', function (Blueprint $table) {
            $table->dropIndex('wa_conversations_web_session');
            $table->dropColumn('channel');
        });

        Schema::table('whatsapp_chatbots', function (Blueprint $table) {
            $table->dropColumn('public_key');
        });
    }
};
