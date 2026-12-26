<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use App\Services\KeywordExtractor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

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

        $analysis = $this->extractor->analyzePdf($request->file('cv')->getRealPath());
        $keywords = $analysis['keywords'];

        if (empty($keywords)) {
            throw ValidationException::withMessages([
                'cv' => ['Aucun texte exploitable n’a pu être extrait de ce PDF. Vérifiez qu’il contient du texte sélectionnable (et non un scan ou une image) puis réessayez.'],
            ]);
        }

        $jobs = JobListing::query()
            ->where('status', 'active')
            ->get(['id', 'title', 'category', 'summary']);

        $matches = $this->extractor->matchAll($keywords, $jobs);

        return response()->json([
            'keywords_count' => count($keywords),
            'top_keywords' => array_slice($keywords, 0, 12),
            'profile' => $analysis['profile'],
            'scores' => $matches['scores'],
            'details' => $matches['details'],
        ]);
    }
}
