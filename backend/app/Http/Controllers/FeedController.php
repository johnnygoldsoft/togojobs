<?php

namespace App\Http\Controllers;

use App\Models\JobListing;
use Illuminate\Http\Response;

class FeedController extends Controller
{
    public function __invoke(): Response
    {
        $jobs = JobListing::query()
            ->with('source')
            ->where('status', 'active')
            ->orderByDesc('published_at')
            ->limit(30)
            ->get();

        $xml = view('feed.rss', compact('jobs'))->render();

        return response($xml, 200, [
            'Content-Type' => 'application/rss+xml; charset=UTF-8',
        ]);
    }
}
