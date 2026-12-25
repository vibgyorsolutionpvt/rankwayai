<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::table('crm_leads')
            ->whereNotNull('score')
            ->where('score', '>', 10)
            ->get(['id', 'score'])
            ->each(function (object $lead): void {
                $score = max(0, min(10, (int) round(((int) $lead->score) / 10)));
                $band = match (true) {
                    $score >= 8 => 'hot',
                    $score >= 4 => 'warm',
                    default => 'cold',
                };

                DB::table('crm_leads')->where('id', $lead->id)->update([
                    'score' => $score,
                    'score_band' => $band,
                ]);
            });
    }

    public function down(): void
    {
        DB::table('crm_leads')
            ->whereNotNull('score')
            ->where('score', '<=', 10)
            ->get(['id', 'score'])
            ->each(function (object $lead): void {
                $score = min(100, ((int) $lead->score) * 10);
                $band = match (true) {
                    $score >= 71 => 'hot',
                    $score >= 31 => 'warm',
                    default => 'cold',
                };

                DB::table('crm_leads')->where('id', $lead->id)->update([
                    'score' => $score,
                    'score_band' => $band,
                ]);
            });
    }
};
