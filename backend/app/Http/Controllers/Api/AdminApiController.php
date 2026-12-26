<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\JobListing;
use App\Models\JobReport;
use App\Models\ScrapeLog;
use App\Models\Source;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminApiController extends Controller
{
    public static function applyVerification(JobListing $job, string $status, ?int $adminId = null): void
    {
        $job->update([
            'verification_status' => $status,
            'verified_at' => $status === 'verified' ? now() : null,
            'verified_by' => $status === 'verified' ? $adminId : null,
        ]);
    }

    public function stats(): JsonResponse
    {
        return response()->json([
            'users_count' => User::count(),
            'active_jobs_count' => JobListing::where('status', 'active')->count(),
            'verified_jobs_count' => JobListing::where('verification_status', 'verified')->count(),
            'sources_count' => Source::count(),
            'articles_count' => Article::count(),
            'published_articles_count' => Article::published()->count(),
            'categories_count' => ArticleCategory::count(),
            'pending_reports_count' => JobReport::where('status', 'pending')->count(),
            'sources' => Source::withCount('jobListings')->orderBy('name')->get(),
            'logs' => ScrapeLog::with('source:id,name')->orderByDesc('executed_at')->limit(15)->get(),
            'reports' => JobReport::with(['job:id,title,company,verification_status', 'user:id,name'])
                ->where('status', 'pending')
                ->orderByDesc('created_at')
                ->limit(5)
                ->get(),
        ]);
    }

    public function storeSource(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'base_url' => ['required', 'url', 'max:500'],
            'scraper_type' => ['required', 'in:'.implode(',', \App\Services\ScraperManager::TYPES)],
            'is_active' => ['boolean'],
        ]);

        $source = Source::create([
            'name' => $validated['name'],
            'base_url' => $validated['base_url'],
            'scraper_type' => $validated['scraper_type'],
            'is_active' => $validated['is_active'] ?? true,
        ]);

        return response()->json(['source' => $source], 201);
    }

    public function toggleSource(Source $source): JsonResponse
    {
        $source->update(['is_active' => ! $source->is_active]);

        return response()->json(['source' => $source->fresh()]);
    }

    public function deleteSource(Source $source): JsonResponse
    {
        $source->delete();

        return response()->json(['message' => 'Source supprimée.']);
    }

    public function scrapeSource(Source $source, \App\Services\ScraperManager $manager): JsonResponse
    {
        $log = $manager->scrapeSource($source);

        return response()->json([
            'log' => $log->load('source:id,name'),
        ]);
    }

    public function jobs(Request $request): JsonResponse
    {
        $query = JobListing::query()
            ->with('source:id,name')
            ->withCount(['reports as reports_count' => fn ($q) => $q->whereIn('status', ['pending', 'confirmed'])])
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        if ($status = trim((string) $request->query('status', ''))) {
            $query->where('status', $status);
        }

        if ($verification = trim((string) $request->query('verification', ''))) {
            if (in_array($verification, JobListing::VERIFICATION_STATUSES, true)) {
                $query->where('verification_status', $verification);
            }
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%");
            });
        }

        return response()->json(['jobs' => $query->paginate(20)]);
    }

    public function updateJobStatus(Request $request, JobListing $job): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:active,expired'],
        ]);

        $job->update(['status' => $validated['status']]);

        return response()->json(['job' => $job->fresh()->load('source:id,name')]);
    }

    public function updateJobVerification(Request $request, JobListing $job): JsonResponse
    {
        $validated = $request->validate([
            'verification_status' => ['required', 'in:'.implode(',', JobListing::VERIFICATION_STATUSES)],
        ]);

        self::applyVerification($job, $validated['verification_status'], $request->user()?->id);

        return response()->json(['job' => $job->fresh()->load('source:id,name')]);
    }

    public function deleteJob(JobListing $job): JsonResponse
    {
        $job->delete();

        return response()->json(['message' => 'Offre supprimée.']);
    }
}
