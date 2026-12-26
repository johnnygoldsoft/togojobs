<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use App\Services\KeywordExtractor;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function __construct(private readonly KeywordExtractor $extractor)
    {
    }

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
        $path = $request->file('cv')->storeAs(
            "cvs/{$user->id}",
            'cv-'.Str::lower(Str::random(10)).'.pdf',
            'local'
        );
        $analysis = $this->extractor->analyzePdf(Storage::disk('local')->path($path));
        $keywords = $analysis['keywords'];

        if (empty($keywords)) {
            Storage::disk('local')->delete($path);

            throw ValidationException::withMessages([
                'cv' => ['Aucun texte exploitable n’a pu être extrait de ce PDF. Vérifiez qu’il contient du texte sélectionnable (et non un scan ou une image) puis réessayez.'],
            ]);
        }

        if ($user->cv_path) {
            Storage::disk('local')->delete($user->cv_path);
        }

        $user->update([
            'cv_path' => $path,
            'cv_keywords' => $keywords,
            'cv_profile' => $analysis['profile'],
        ]);

        return response()->json([
            'user' => $user->fresh(),
            'has_cv' => true,
            'keywords_count' => count($keywords),
            'top_keywords' => array_slice($keywords, 0, 12),
            'profile' => $analysis['profile'],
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
            'cv_profile' => null,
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
            return response()->json(['scores' => [], 'details' => []]);
        }

        $jobs = JobListing::query()
            ->where('status', 'active')
            ->get(['id', 'title', 'category', 'summary']);

        $matches = $this->extractor->matchAll($keywords, $jobs);

        return response()->json([
            'scores' => $matches['scores'],
            'details' => $matches['details'],
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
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
