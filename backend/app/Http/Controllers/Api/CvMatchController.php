<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Smalot\PdfParser\Parser;

class CvMatchController extends Controller
{
    private const STOPWORDS = [
        'pour', 'avec', 'dans', 'plus', 'sans', 'sous', 'entre', 'vers', 'chez',
        'this', 'that', 'with', 'from', 'have', 'will', 'your', 'about', 'work',
        'experience', 'année', 'années', 'ans', 'togo', 'lomé', 'stage', 'emploi',
        'poste', 'mission', 'profil', 'formation', 'diplôme', 'licence', 'master',
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $request->validate([
            'cv' => ['required', 'file', 'mimes:pdf', 'max:5120'],
        ]);

        $parser = new Parser();
        $pdf = $parser->parseFile($request->file('cv')->getRealPath());
        $text = mb_strtolower($pdf->getText());

        $tokens = preg_split('/[^\p{L}\p{N}+#]+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $keywords = array_values(array_unique(array_filter($tokens, function (string $word) {
            return mb_strlen($word) >= 4 && ! in_array($word, self::STOPWORDS, true);
        })));

        $jobs = JobListing::query()
            ->where('status', 'active')
            ->get(['id', 'title', 'category', 'summary']);

        $scores = [];
        foreach ($jobs as $job) {
            $haystack = mb_strtolower($job->title . ' ' . ($job->category ?? '') . ' ' . ($job->summary ?? ''));
            $jobTokens = array_unique(array_filter(
                preg_split('/[^\p{L}\p{N}+#]+/u', $haystack, -1, PREG_SPLIT_NO_EMPTY) ?: [],
                fn (string $w) => mb_strlen($w) >= 4 && ! in_array($w, self::STOPWORDS, true)
            ));

            if (empty($jobTokens)) {
                $scores[$job->id] = 0;
                continue;
            }

            $matched = count(array_intersect($jobTokens, $keywords));
            $scores[$job->id] = min(99, (int) round(($matched / max(1, count($jobTokens))) * 100));
        }

        arsort($scores);

        return response()->json([
            'keywords_count' => count($keywords),
            'top_keywords' => array_slice($keywords, 0, 12),
            'scores' => $scores,
        ]);
    }
}
