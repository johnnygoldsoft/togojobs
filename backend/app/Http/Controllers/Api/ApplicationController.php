<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\JobApplication;
use App\Models\JobListing;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ApplicationController extends Controller
{
    private const JOB_RELATIONS = [
        'job:id,title,company,location,job_type,status,deadline_at,verification_status,source_id,source_url',
        'job.source:id,name',
    ];

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $applications = JobApplication::query()
            ->with(self::JOB_RELATIONS)
            ->where('user_id', $user->id)
            ->orderByRaw('next_follow_up_at IS NULL')
            ->orderBy('next_follow_up_at')
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'applications' => $applications,
            'summary' => $this->summary($user),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'job_listing_id' => ['nullable', 'integer', 'exists:job_listings,id'],
            'title' => ['nullable', 'string', 'max:255', 'required_without:job_listing_id'],
            'company' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'status' => ['nullable', 'in:'.implode(',', JobApplication::STATUSES)],
            'applied_at' => ['nullable', 'date'],
            'next_follow_up_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $user = $request->user();
        $job = isset($validated['job_listing_id'])
            ? JobListing::with('source:id,name')->find($validated['job_listing_id'])
            : null;

        if ($job) {
            $existing = JobApplication::query()
                ->with(self::JOB_RELATIONS)
                ->where('user_id', $user->id)
                ->where('job_listing_id', $job->id)
                ->first();

            if ($existing) {
                return response()->json([
                    'application' => $existing,
                    'already_exists' => true,
                    'summary' => $this->summary($user),
                ]);
            }
        }

        $status = $validated['status'] ?? 'applied';
        $appliedAt = $validated['applied_at'] ?? ($status === 'applied' ? now() : null);
        $followUp = $validated['next_follow_up_at'] ?? ($status === 'applied' ? now()->addDays(7)->toDateString() : null);

        $application = JobApplication::create([
            'user_id' => $user->id,
            'job_listing_id' => $job?->id,
            'title' => $validated['title'] ?? $job->title,
            'company' => $validated['company'] ?? $job?->company,
            'location' => $validated['location'] ?? $job?->location,
            'source_name' => $validated['source_name'] ?? $job?->source?->name,
            'source_url' => $validated['source_url'] ?? $job?->source_url,
            'status' => $status,
            'applied_at' => $appliedAt,
            'next_follow_up_at' => $followUp,
            'notes' => isset($validated['notes']) && trim((string) $validated['notes']) !== ''
                ? trim((string) $validated['notes'])
                : null,
        ]);

        $this->track($request, 'application_created', $application, ['status' => $application->status]);

        return response()->json([
            'application' => $application->fresh()->load(self::JOB_RELATIONS),
            'already_exists' => false,
            'summary' => $this->summary($user),
        ], 201);
    }

    public function update(Request $request, JobApplication $application): JsonResponse
    {
        $this->authorizeOwner($request, $application);

        $validated = $request->validate([
            'title' => ['sometimes', 'string', 'max:255'],
            'company' => ['nullable', 'string', 'max:255'],
            'source_name' => ['nullable', 'string', 'max:255'],
            'source_url' => ['nullable', 'url', 'max:500'],
            'status' => ['sometimes', 'in:'.implode(',', JobApplication::STATUSES)],
            'applied_at' => ['nullable', 'date'],
            'next_follow_up_at' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $oldStatus = $application->status;

        if (($validated['status'] ?? null) === 'applied' && empty($application->applied_at) && empty($validated['applied_at'])) {
            $validated['applied_at'] = now();
        }

        if (
            ($validated['status'] ?? null) === 'applied'
            && ! array_key_exists('next_follow_up_at', $validated)
            && empty($application->next_follow_up_at)
        ) {
            $validated['next_follow_up_at'] = now()->addDays(7)->toDateString();
        }

        $application->update($validated);

        if (isset($validated['status']) && $validated['status'] !== $oldStatus) {
            $this->track($request, 'application_status_changed', $application, [
                'from' => $oldStatus,
                'to' => $validated['status'],
            ]);
        }

        return response()->json([
            'application' => $application->fresh()->load(self::JOB_RELATIONS),
            'summary' => $this->summary($request->user()),
        ]);
    }

    public function destroy(Request $request, JobApplication $application): JsonResponse
    {
        $this->authorizeOwner($request, $application);

        $application->delete();

        return response()->json([
            'message' => 'Candidature supprimée.',
            'summary' => $this->summary($request->user()),
        ]);
    }

    private function authorizeOwner(Request $request, JobApplication $application): void
    {
        abort_unless($application->user_id === $request->user()->id, 403, 'Cette candidature ne vous appartient pas.');
    }

    private function summary(User $user): array
    {
        $applications = JobApplication::query()
            ->where('user_id', $user->id)
            ->get(['status', 'next_follow_up_at']);

        $byStatus = array_fill_keys(JobApplication::STATUSES, 0);
        foreach ($applications as $application) {
            if (isset($byStatus[$application->status])) {
                $byStatus[$application->status]++;
            }
        }

        $endOfToday = now()->endOfDay();
        $active = $applications->filter(
            fn (JobApplication $application) => in_array($application->status, JobApplication::ACTIVE_STATUSES, true)
                && $application->next_follow_up_at !== null
        );

        return [
            'total' => $applications->count(),
            'by_status' => $byStatus,
            'due_count' => $active->filter(fn (JobApplication $app) => $app->next_follow_up_at->lte($endOfToday))->count(),
            'upcoming_count' => $active->filter(fn (JobApplication $app) => $app->next_follow_up_at->gt($endOfToday))->count(),
        ];
    }

    private function track(Request $request, string $eventType, JobApplication $application, array $metadata = []): void
    {
        AnalyticsEvent::create([
            'event_type' => $eventType,
            'path' => '/mon-espace/candidatures',
            'subject_type' => 'application',
            'subject_id' => $application->id,
            'visitor_id' => $request->header('X-Visitor-Id') ?? 'user-'.$application->user_id,
            'metadata' => $metadata,
            'created_at' => now(),
        ]);
    }
}
