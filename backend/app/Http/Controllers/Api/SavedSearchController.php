<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\JobListing;
use App\Models\SavedSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

class SavedSearchController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $searches = SavedSearch::query()
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get();

        $searches->each(function (SavedSearch $search) {
            $search->setAttribute('matches_count', JobListing::query()->matching($search)->count());
        });

        return response()->json(['searches' => $searches]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $this->validateSearch($request);
        $criteria = $this->criteria($validated);

        if (empty(array_filter($criteria, fn ($value) => filled($value)))) {
            throw ValidationException::withMessages([
                'criteria' => ['Choisissez au moins un critère (mot-clé, contrat, ville ou domaine).'],
            ]);
        }

        $user = $request->user();
        $frequency = $validated['frequency'] ?? 'daily';
        $label = trim((string) ($validated['label'] ?? ''));

        $existing = SavedSearch::query()
            ->where('user_id', $user->id)
            ->where(function ($query) use ($criteria) {
                foreach ($criteria as $field => $value) {
                    if (filled($value)) {
                        $query->where($field, $value);
                    } else {
                        $query->whereNull($field);
                    }
                }
            })
            ->first();

        if ($existing) {
            $existing->update([
                'label' => $label !== '' ? $label : $existing->label,
                'frequency' => $frequency,
                'is_active' => true,
            ]);

            return response()->json([
                'saved_search' => $existing->fresh(),
                'already_exists' => true,
                'message' => 'Cette recherche est déjà enregistrée : alerte réactivée.',
            ]);
        }

        $search = new SavedSearch(array_merge($criteria, [
            'user_id' => $user->id,
            'frequency' => $frequency,
            'is_active' => true,
        ]));
        $search->label = $label !== '' ? $label : $search->criteria_summary;
        $search->save();

        $search->setAttribute('matches_count', JobListing::query()->matching($search)->count());

        AnalyticsEvent::create([
            'event_type' => 'saved_search_created',
            'path' => '/offres',
            'subject_type' => 'saved_search',
            'subject_id' => $search->id,
            'visitor_id' => $request->header('X-Visitor-Id') ?? 'user-'.$user->id,
            'metadata' => [
                'frequency' => $search->frequency,
                'criteria' => array_filter($criteria, fn ($value) => filled($value)),
            ],
            'created_at' => now(),
        ]);

        return response()->json([
            'saved_search' => $search,
            'already_exists' => false,
            'message' => 'Alerte créée. Vous recevrez les nouvelles offres correspondantes.',
        ], 201);
    }

    public function update(Request $request, SavedSearch $savedSearch): JsonResponse
    {
        $this->authorizeOwner($request, $savedSearch);

        $validated = $this->validateSearch($request, true);

        $updates = [];
        if (array_key_exists('label', $validated)) {
            $updates['label'] = trim((string) $validated['label']);
        }
        if (array_key_exists('frequency', $validated)) {
            $updates['frequency'] = $validated['frequency'];
        }
        if (array_key_exists('is_active', $validated)) {
            $updates['is_active'] = (bool) $validated['is_active'];
        }

        foreach (['q', 'job_type', 'location', 'category'] as $field) {
            if (array_key_exists($field, $validated)) {
                $updates[$field] = filled($validated[$field]) ? trim((string) $validated[$field]) : null;
            }
        }

        $criteriaValues = [
            'q' => array_key_exists('q', $updates) ? $updates['q'] : $savedSearch->q,
            'job_type' => array_key_exists('job_type', $updates) ? $updates['job_type'] : $savedSearch->job_type,
            'location' => array_key_exists('location', $updates) ? $updates['location'] : $savedSearch->location,
            'category' => array_key_exists('category', $updates) ? $updates['category'] : $savedSearch->category,
        ];

        if (empty(array_filter($criteriaValues, fn ($value) => filled($value)))) {
            throw ValidationException::withMessages([
                'criteria' => ['Conservez au moins un critère de recherche.'],
            ]);
        }

        if (array_key_exists('label', $updates) && $updates['label'] === '') {
            unset($updates['label']);
        }

        $savedSearch->update($updates);
        $fresh = $savedSearch->fresh();
        $fresh->setAttribute('matches_count', JobListing::query()->matching($fresh)->count());

        return response()->json(['saved_search' => $fresh]);
    }

    public function destroy(Request $request, SavedSearch $savedSearch): JsonResponse
    {
        $this->authorizeOwner($request, $savedSearch);

        $savedSearch->delete();

        return response()->json(['message' => 'Alerte supprimée.']);
    }

    public function unsubscribe(string $token): JsonResponse
    {
        $search = SavedSearch::query()->where('unsubscribe_token', $token)->first();

        if (! $search) {
            return response()->json(['message' => 'Lien de désinscription invalide ou expiré.'], 404);
        }

        if ($search->is_active) {
            $search->update(['is_active' => false]);
        }

        return response()->json([
            'message' => 'Vous ne recevrez plus d’alertes pour cette recherche.',
            'label' => $search->label,
        ]);
    }

    private function validateSearch(Request $request, bool $partial = false): array
    {
        $required = $partial ? 'sometimes' : 'nullable';

        return $request->validate([
            'label' => ['nullable', 'string', 'max:120'],
            'q' => ['nullable', 'string', 'max:160'],
            'job_type' => ['nullable', 'string', 'max:40'],
            'location' => ['nullable', 'string', 'max:120'],
            'category' => ['nullable', 'string', 'max:120'],
            'frequency' => [$required, 'in:'.implode(',', SavedSearch::FREQUENCIES)],
            'is_active' => ['sometimes', 'boolean'],
        ]);
    }

    private function criteria(array $validated): array
    {
        return [
            'q' => filled($validated['q'] ?? null) ? trim((string) $validated['q']) : null,
            'job_type' => filled($validated['job_type'] ?? null) ? trim((string) $validated['job_type']) : null,
            'location' => filled($validated['location'] ?? null) ? trim((string) $validated['location']) : null,
            'category' => filled($validated['category'] ?? null) ? trim((string) $validated['category']) : null,
        ];
    }

    private function authorizeOwner(Request $request, SavedSearch $savedSearch): void
    {
        abort_unless($savedSearch->user_id === $request->user()->id, 403, 'Cette alerte ne vous appartient pas.');
    }
}
