<?php

namespace App\Services;

use App\Models\JobListing;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TelegramNotifier
{
    public function notifyNewJob(JobListing $job): void
    {
        $token = env('TELEGRAM_BOT_TOKEN');
        $chatId = env('TELEGRAM_CHAT_ID');

        if (empty($token) || empty($chatId)) {
            return;
        }

        $text = implode("\n", array_filter([
            "🆕 <b>{$job->title}</b>",
            "📌 Type : {$job->job_type}",
            $job->company ? "🏢 Entreprise : {$job->company}" : null,
            $job->location ? "📍 Lieu : {$job->location}" : null,
            "🔗 " . route('jobs.show', $job),
        ]));

        try {
            Http::timeout(5)->post("https://api.telegram.org/bot{$token}/sendMessage", [
                'chat_id' => $chatId,
                'text' => $text,
                'parse_mode' => 'HTML',
            ]);
        } catch (\Throwable $e) {
            Log::warning('Telegram notification failed: ' . $e->getMessage());
        }
    }
}
