<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('crm_leads', function (Blueprint $table) {
            $table->string('looking_for')->nullable()->after('company');
            $table->text('requirement')->nullable()->after('looking_for');
            $table->string('timeline')->nullable()->after('requirement');
            $table->string('budget')->nullable()->after('timeline');
        });
    }

    public function down(): void
    {
        Schema::table('crm_leads', function (Blueprint $table) {
            $table->dropColumn(['looking_for', 'requirement', 'timeline', 'budget']);
        });
    }
};
