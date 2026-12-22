<?php

namespace App\Http\Controllers;

use App\Models\JobListing;
use Illuminate\Http\Request;
use Illuminate\View\View;

class JobController extends Controller
{
    public function index(Request $request): View
    {
        $query = JobListing::query()
            ->with('source')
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

        $jobs = $query->orderByDesc('published_at')->paginate(12)->withQueryString();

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

        return view('jobs.index', compact('jobs', 'locations', 'categories'));
    }

    public function show(JobListing $job): View
    {
        $job->load('source');

        return view('jobs.show', compact('job'));
    }
}
