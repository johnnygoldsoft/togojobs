<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class JobController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = JobListing::query()
            ->with('source:id,name')
            ->where('status', 'active');

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('company', 'like', "%{$search}%")
                    ->orWhere('summary', 'like', "%{$search}%");
            });
        }

        if ($jobType = trim((string) $request->query('job_type', ''))) {
            $query->where('job_type', $jobType);
        }

        if ($location = trim((string) $request->query('location', ''))) {
            $query->where('location', $location);
        }

        if ($category = trim((string) $request->query('category', ''))) {
            $query->where('category', $category);
        }

        $sort = trim((string) $request->query('sort', 'recent'));
        if ($sort === 'deadline') {
            $query->orderByRaw('deadline_at IS NULL')->orderBy('deadline_at');
        } else {
            $query->orderByDesc('published_at')->orderByDesc('id');
        }

        $jobs = $query->paginate(12)->withQueryString();

        $locations = JobListing::query()
            ->where('status', 'active')
            ->whereNotNull('location')
            ->distinct()
            ->orderBy('location')
            ->pluck('location');

        $categories = JobListing::query()
            ->where('status', 'active')
            ->whereNotNull('category')
            ->distinct()
            ->orderBy('category')
            ->pluck('category');

        return response()->json([
            'jobs' => $jobs,
            'locations' => $locations,
            'categories' => $categories,
        ]);
    }

    public function show(JobListing $job): JsonResponse
    {
        $job->load('source:id,name');
        $job->loadCount([
            'reports as reports_count' => fn ($q) => $q->whereIn('status', ['pending', 'confirmed']),
        ]);

        return response()->json($job);
    }
}
