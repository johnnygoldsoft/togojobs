<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ScrapeSourceJob;
use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\JobListing;
use App\Models\ScrapeLog;
use App\Models\Source;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminApiController extends Controller
{
    public function stats(): JsonResponse
    {
        return response()->json([
            'users_count' => User::count(),
            'active_jobs_count' => JobListing::where('status', 'active')->count(),
            'sources_count' => Source::count(),
            'articles_count' => Article::count(),
            'published_articles_count' => Article::published()->count(),
            'categories_count' => ArticleCategory::count(),
            'sources' => Source::withCount('jobListings')->orderBy('name')->get(),
            'logs' => ScrapeLog::with('source:id,name')->orderByDesc('executed_at')->limit(15)->get(),
        ]);
    }

    public function storeSource(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'base_url' => ['required', 'url', 'max:500'],
            'scraper_type' => ['required', 'in:rss,html,mock'],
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

    public function scrapeSource(Source $source): JsonResponse
    {
        ScrapeSourceJob::dispatch($source->id);

        return response()->json([
            'queued' => true,
            'message' => 'Scraping de « '.$source->name.' » lancé en arrière-plan.',
        ], 202);
    }

    public function jobs(Request $request): JsonResponse
    {
        $query = JobListing::query()
            ->with('source:id,name')
            ->orderByDesc('published_at')
            ->orderByDesc('id');

        if ($status = trim((string) $request->query('status', ''))) {
            $query->where('status', $status);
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

    public function deleteJob(JobListing $job): JsonResponse
    {
        $job->delete();

        return response()->json(['message' => 'Offre supprimée.']);
    }
}
