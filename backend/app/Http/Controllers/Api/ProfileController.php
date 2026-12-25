<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Smalot\PdfParser\Parser;

class ProfileController extends Controller
{
    private const STOPWORDS = [
        'pour', 'avec', 'dans', 'plus', 'sans', 'sous', 'entre', 'vers', 'chez',
        'this', 'that', 'with', 'from', 'have', 'will', 'your', 'about', 'work',
        'experience', 'année', 'années', 'ans', 'togo', 'lomé', 'stage', 'emploi',
        'poste', 'mission', 'profil', 'formation', 'diplôme', 'licence', 'master',
    ];

    public function show(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'user' => $user,
            'has_cv' => ! empty($user->cv_path),
            'favorite_ids' => $user->favoriteJobs()->pluck('job_listings.id'),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'preferred_category' => ['nullable', 'string', 'max:100'],
            'preferred_location' => ['nullable', 'string', 'max:100'],
        ]);

        $user = $request->user();
        $user->update($validated);

        return response()->json(['user' => $user->fresh()]);
    }

    public function uploadCv(Request $request): JsonResponse
    {
        $request->validate([
            'cv' => ['required', 'file', 'mimes:pdf', 'max:5120'],
        ]);

        $user = $request->user();

        if ($user->cv_path) {
            Storage::disk('local')->delete($user->cv_path);
        }

        $path = $request->file('cv')->storeAs("cvs/{$user->id}", 'cv.pdf', 'local');

        $parser = new Parser();
        $pdf = $parser->parseFile(Storage::disk('local')->path($path));
        $text = mb_strtolower($pdf->getText());

        $tokens = preg_split('/[^\p{L}\p{N}+#]+/u', $text, -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $keywords = array_values(array_unique(array_filter($tokens, function (string $word) {
            return mb_strlen($word) >= 4 && ! in_array($word, self::STOPWORDS, true);
        })));

        $user->update([
            'cv_path' => $path,
            'cv_keywords' => $keywords,
        ]);

        return response()->json([
            'user' => $user->fresh(),
            'has_cv' => true,
            'top_keywords' => array_slice($keywords, 0, 12),
        ]);
    }

    public function deleteCv(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->cv_path) {
            Storage::disk('local')->delete($user->cv_path);
        }

        $user->update([
            'cv_path' => null,
            'cv_keywords' => null,
        ]);

        return response()->json([
            'user' => $user->fresh(),
            'has_cv' => false,
        ]);
    }

    public function matches(Request $request): JsonResponse
    {
        $keywords = $request->user()->cv_keywords ?? [];

        if (empty($keywords)) {
            return response()->json(['scores' => []]);
        }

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

        return response()->json(['scores' => $scores]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (! \Illuminate\Support\Facades\Hash::check($validated['current_password'], $user->password)) {
            throw \Illuminate\Validation\ValidationException::withMessages([
                'current_password' => ['Mot de passe actuel incorrect.'],
            ]);
        }

        $user->update(['password' => $validated['password']]);

        return response()->json(['message' => 'Mot de passe mis à jour.']);
    }

    public function addFavorite(Request $request, JobListing $job): JsonResponse
    {
        $request->user()->favoriteJobs()->syncWithoutDetaching([$job->id]);

        return response()->json([
            'favorite_ids' => $request->user()->favoriteJobs()->pluck('job_listings.id'),
        ]);
    }

    public function removeFavorite(Request $request, JobListing $job): JsonResponse
    {
        $request->user()->favoriteJobs()->detach($job->id);

        return response()->json([
            'favorite_ids' => $request->user()->favoriteJobs()->pluck('job_listings.id'),
        ]);
    }
}
