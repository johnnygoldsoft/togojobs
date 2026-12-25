<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\JobListing;
use App\Services\KeywordExtractor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PreparationController extends Controller
{
    public function __construct(private readonly KeywordExtractor $extractor)
    {
    }

    public function show(Request $request, JobListing $job): JsonResponse
    {
        $job->load('source:id,name');
        $user = $request->user('sanctum');
        $cvKeywords = $user?->cv_keywords ?? [];
        $hasCv = ! empty($user?->cv_path) && ! empty($cvKeywords);

        $diagnostic = $this->extractor->diagnose($cvKeywords, $job);
        $letter = $this->extractor->coverLetterTemplate($user, $job, $diagnostic['matched'], $diagnostic['missing']);

        AnalyticsEvent::create([
            'event_type' => 'preparation_viewed',
            'path' => '/offres/'.$job->id,
            'subject_type' => 'job',
            'subject_id' => $job->id,
            'visitor_id' => $request->header('X-Visitor-Id') ?? ($user ? 'user-'.$user->id : sha1($request->ip() ?? 'anon')),
            'metadata' => ['has_cv' => $hasCv],
            'created_at' => now(),
        ]);

        return response()->json([
            'has_cv' => $hasCv,
            'diagnostic' => $diagnostic,
            'checklist' => $this->extractor->checklist(),
            'letter' => $letter,
            'job' => [
                'id' => $job->id,
                'title' => $job->title,
                'company' => $job->company,
                'location' => $job->location,
                'job_type' => $job->job_type,
                'source_url' => $job->source_url,
                'source' => $job->source,
            ],
        ]);
    }
}
