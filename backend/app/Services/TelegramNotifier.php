<?php

namespace App\Services;

use App\Models\JobListing;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TelegramNotifier
{
    public function notifyNewJob(JobListing $job): void
    {
        $token = (string) config('services.telegram.bot_token');
        $chatId = (string) config('services.telegram.chat_id');

        if ($token === '' || $chatId === '') {
            return;
        }

        $frontendUrl = rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');
        $jobUrl = $frontendUrl.'/offres/'.$job->id;

        $text = implode("\n", array_filter([
            "🆕 <b>{$job->title}</b>",
            "📌 Type : {$job->job_type}",
            $job->company ? "🏢 Entreprise : {$job->company}" : null,
            $job->location ? "📍 Lieu : {$job->location}" : null,
            "🔗 {$jobUrl}",
        ]));

        try {
            Http::timeout(5)->post("https://api.telegram.org/bot{$token}/sendMessage", [
                'chat_id' => $chatId,
                'text' => $text,
                'parse_mode' => 'HTML',
            ]);
        } catch (\Throwable $e) {
            Log::warning('Telegram notification failed: '.$e->getMessage());
        }
    }
}
