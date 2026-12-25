<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\Article;
use App\Models\JobApplication;
use App\Models\JobListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AnalyticsController extends Controller
{
    private const EVENT_TYPES = [
        'page_view',
        'job_view',
        'job_click',
        'job_search',
        'article_view',
        'article_share',
        'report_submitted',
        'application_created',
        'application_status_changed',
        'saved_search_created',
        'alert_email_sent',
        'preparation_viewed',
        'observatory_view',
    ];

    public function track(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'event_type' => ['required', 'in:'.implode(',', self::EVENT_TYPES)],
            'path' => ['nullable', 'string', 'max:500'],
            'subject_type' => ['nullable', 'in:job,article,page,application,saved_search'],
            'subject_id' => ['nullable', 'integer', 'min:1'],
            'metadata' => ['nullable', 'array'],
            'visitor_id' => ['nullable', 'string', 'max:100'],
        ]);

        AnalyticsEvent::create([
            'event_type' => $validated['event_type'],
            'path' => $validated['path'] ?? null,
            'subject_type' => $validated['subject_type'] ?? null,
            'subject_id' => $validated['subject_id'] ?? null,
            'visitor_id' => $validated['visitor_id'] ?? $request->header('X-Visitor-Id') ?? sha1($request->ip() ?? 'anon'),
            'metadata' => $validated['metadata'] ?? null,
            'created_at' => now(),
        ]);

        return response()->json(['ok' => true], 201);
    }

    public function overview(Request $request): JsonResponse
    {
        $days = min(90, max(7, (int) $request->query('days', 30)));
        $since = Carbon::today()->subDays($days - 1);

        $events = AnalyticsEvent::query()
            ->where('created_at', '>=', $since)
            ->get(['event_type', 'visitor_id', 'created_at', 'subject_type', 'subject_id', 'metadata']);

        $byType = $events->countBy('event_type');
        $uniqueVisitors = $events->pluck('visitor_id')->filter()->unique()->count();

        $daily = [];
        for ($i = 0; $i < $days; $i++) {
            $day = $since->copy()->addDays($i)->toDateString();
            $daily[$day] = [
                'date' => $day,
                'page_views' => 0,
                'job_clicks' => 0,
                'article_views' => 0,
                'article_shares' => 0,
                'applications' => 0,
            ];
        }

        foreach ($events as $event) {
            $day = $event->created_at?->toDateString();
            if (! $day || ! isset($daily[$day])) {
                continue;
            }
            match ($event->event_type) {
                'page_view' => $daily[$day]['page_views']++,
                'job_click' => $daily[$day]['job_clicks']++,
                'article_view' => $daily[$day]['article_views']++,
                'article_share' => $daily[$day]['article_shares']++,
                'application_created' => $daily[$day]['applications']++,
                default => null,
            };
        }

        $periodApplications = JobApplication::query()
            ->where('created_at', '>=', $since)
            ->get(['status']);

        $periodStatuses = array_fill_keys(JobApplication::STATUSES, 0);
        foreach ($periodApplications as $application) {
            if (isset($periodStatuses[$application->status])) {
                $periodStatuses[$application->status]++;
            }
        }

        $allStatuses = JobApplication::query()
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->all();

        $interviewEvents = $events->where('event_type', 'application_status_changed')
            ->filter(fn ($event) => in_array($event->metadata['to'] ?? null, ['interview', 'offer'], true))
            ->count();

        $funnel = [
            'job_views' => $byType['job_view'] ?? 0,
            'job_clicks' => $byType['job_click'] ?? 0,
            'applications' => $periodApplications->count(),
            'interviews_or_offers' => $periodApplications->whereIn('status', ['interview', 'offer'])->count(),
            'interview_events' => $interviewEvents,
        ];

        $jobClicks = $events->where('event_type', 'job_click')
            ->where('subject_type', 'job')
            ->countBy('subject_id')
            ->sortDesc()
            ->take(5);

        $topJobs = JobListing::query()
            ->whereIn('id', $jobClicks->keys())
            ->get(['id', 'title', 'company'])
            ->map(fn ($job) => [
                'id' => $job->id,
                'title' => $job->title,
                'company' => $job->company,
                'clicks' => $jobClicks[$job->id] ?? 0,
            ])
            ->sortByDesc('clicks')
            ->values();

        $topArticles = Article::query()
            ->orderByDesc('views_count')
            ->limit(5)
            ->get(['id', 'title', 'slug', 'views_count', 'shares_count', 'status']);

        return response()->json([
            'range_days' => $days,
            'totals' => [
                'events' => $events->count(),
                'page_views' => $byType['page_view'] ?? 0,
                'job_views' => $byType['job_view'] ?? 0,
                'job_clicks' => $byType['job_click'] ?? 0,
                'job_searches' => $byType['job_search'] ?? 0,
                'article_views' => $byType['article_view'] ?? 0,
                'article_shares' => $byType['article_share'] ?? 0,
                'unique_visitors' => $uniqueVisitors,
                'report_submitted' => $byType['report_submitted'] ?? 0,
                'application_created' => $byType['application_created'] ?? 0,
                'application_status_changed' => $byType['application_status_changed'] ?? 0,
                'saved_search_created' => $byType['saved_search_created'] ?? 0,
                'alert_email_sent' => $byType['alert_email_sent'] ?? 0,
                'preparation_viewed' => $byType['preparation_viewed'] ?? 0,
                'observatory_view' => $byType['observatory_view'] ?? 0,
            ],
            'daily' => array_values($daily),
            'top_jobs' => $topJobs,
            'top_articles' => $topArticles,
            'funnel' => $funnel,
            'application_statuses' => [
                'period' => $periodStatuses,
                'all_time' => array_merge($periodStatuses, array_map('intval', $allStatuses)),
            ],
        ]);
    }
}
