<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use App\Models\ScrapeLog;
use App\Models\Source;
use App\Models\User;
use App\Services\ScraperManager;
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

    public function scrapeSource(Source $source, ScraperManager $manager): JsonResponse
    {
        $log = $manager->scrapeSource($source);

        return response()->json(['log' => $log->load('source:id,name')]);
    }
}
