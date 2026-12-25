<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalyticsEvent;
use App\Models\JobListing;
use App\Models\JobReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function store(Request $request, JobListing $job): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'in:'.implode(',', JobReport::REASONS)],
            'details' => ['nullable', 'string', 'max:1000'],
        ]);

        $user = $request->user('sanctum');

        if ($user) {
            $existing = JobReport::query()
                ->where('job_listing_id', $job->id)
                ->where('user_id', $user->id)
                ->where('status', 'pending')
                ->exists();

            if ($existing) {
                return response()->json([
                    'message' => 'Vous avez déjà signalé cette offre. Notre équipe va l’examiner.',
                    'already_reported' => true,
                    'report_status' => 'pending',
                ]);
            }
        }

        JobReport::create([
            'job_listing_id' => $job->id,
            'user_id' => $user?->id,
            'reason' => $validated['reason'],
            'details' => isset($validated['details']) && trim($validated['details']) !== ''
                ? trim($validated['details'])
                : null,
            'status' => 'pending',
        ]);

        AnalyticsEvent::create([
            'event_type' => 'report_submitted',
            'path' => '/offres/'.$job->id,
            'subject_type' => 'job',
            'subject_id' => $job->id,
            'visitor_id' => $request->header('X-Visitor-Id') ?? sha1($request->ip() ?? 'anon'),
            'metadata' => ['reason' => $validated['reason']],
            'created_at' => now(),
        ]);

        return response()->json([
            'message' => 'Merci. Votre signalement a été transmis à notre équipe.',
            'already_reported' => false,
            'report_status' => 'pending',
        ], 201);
    }
}
