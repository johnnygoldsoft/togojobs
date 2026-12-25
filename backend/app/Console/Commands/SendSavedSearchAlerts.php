<?php

namespace App\Console\Commands;

use App\Mail\SavedSearchDigest;
use App\Models\AnalyticsEvent;
use App\Models\JobListing;
use App\Models\SavedSearch;
use Illuminate\Console\Command;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;

class SendSavedSearchAlerts extends Command
{
    protected $signature = 'alerts:send {--dry-run : Afficher les alertes à envoyer sans les envoyer}';

    protected $description = 'Envoie les alertes e-mail des recherches sauvegardées arrivées à échéance.';

    public function handle(): int
    {
        $now = Carbon::now();
        $dryRun = (bool) $this->option('dry-run');
        $checked = 0;
        $sent = 0;
        $skipped = 0;

        SavedSearch::query()
            ->where('is_active', true)
            ->whereHas('user')
            ->with('user')
            ->chunkById(100, function ($searches) use (&$checked, &$sent, &$skipped, $now, $dryRun) {
                foreach ($searches as $search) {
                    $windowDays = $search->frequency === 'weekly' ? 7 : 1;

                    if ($search->last_alerted_at && $search->last_alerted_at->gt($now->copy()->subDays($windowDays))) {
                        $skipped++;

                        continue;
                    }

                    $since = $search->last_alerted_at ? $search->last_alerted_at : $now->copy()->subDays($windowDays);

                    $jobs = JobListing::query()
                        ->matching($search)
                        ->where('created_at', '>=', $since)
                        ->orderByDesc('published_at')
                        ->orderByDesc('id')
                        ->limit(20)
                        ->get();

                    $checked++;

                    if ($jobs->isNotEmpty()) {
                        $sent++;

                        if ($dryRun) {
                            $this->line("[dry-run] {$search->user->email} : {$jobs->count()} offre(s) pour « {$search->label} »");
                        } else {
                            $frontendUrl = rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');
                            $unsubscribeUrl = $frontendUrl.'/desinscription-alertes/'.$search->unsubscribe_token;

                            Mail::to($search->user->email)->queue(
                                new SavedSearchDigest($search, $jobs, $unsubscribeUrl)
                            );

                            AnalyticsEvent::create([
                                'event_type' => 'alert_email_sent',
                                'path' => '/mon-espace/alertes',
                                'subject_type' => 'saved_search',
                                'subject_id' => $search->id,
                                'visitor_id' => 'user-'.$search->user_id,
                                'metadata' => [
                                    'jobs_count' => $jobs->count(),
                                    'frequency' => $search->frequency,
                                ],
                                'created_at' => now(),
                            ]);
                        }
                    }

                    if (! $dryRun) {
                        $search->forceFill(['last_alerted_at' => $now])->save();
                    }
                }
            });

        $this->info("Alertes envoyées : {$sent} (recherches vérifiées : {$checked}, ignorées : {$skipped}).");

        return self::SUCCESS;
    }
}
