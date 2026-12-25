<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use App\Services\KeywordExtractor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CvMatchController extends Controller
{
    public function __construct(private readonly KeywordExtractor $extractor)
    {
    }

    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'cv' => ['required', 'file', 'mimes:pdf', 'max:5120'],
        ]);

        $keywords = $this->extractor->extractFromPdf($request->file('cv')->getRealPath());

        $jobs = JobListing::query()
            ->where('status', 'active')
            ->get(['id', 'title', 'category', 'summary']);

        $scores = $this->extractor->scoresForJobs($keywords, $jobs);

        return response()->json([
            'keywords_count' => count($keywords),
            'top_keywords' => array_slice($keywords, 0, 12),
            'scores' => $scores,
        ]);
    }
}
