<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use App\Models\JobReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = JobReport::query()
            ->with([
                'job:id,title,company,location,job_type,source_id,source_url,status,verification_status',
                'job.source:id,name',
                'user:id,name,email',
                'reviewer:id,name',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        if ($status = trim((string) $request->query('status', ''))) {
            if (in_array($status, JobReport::STATUSES, true)) {
                $query->where('status', $status);
            }
        }

        return response()->json([
            'reports' => $query->paginate(20),
            'counts' => [
                'pending' => JobReport::where('status', 'pending')->count(),
                'confirmed' => JobReport::where('status', 'confirmed')->count(),
                'dismissed' => JobReport::where('status', 'dismissed')->count(),
            ],
        ]);
    }

    public function update(Request $request, JobReport $report): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'in:'.implode(',', JobReport::STATUSES)],
            'admin_note' => ['nullable', 'string', 'max:1000'],
            'job_verification_status' => ['nullable', 'in:'.implode(',', JobListing::VERIFICATION_STATUSES)],
        ]);

        $admin = $request->user();

        DB::transaction(function () use ($report, $validated, $admin) {
            $report->loadMissing('job');

            if ($validated['status'] === 'pending') {
                $report->update([
                    'status' => 'pending',
                    'admin_note' => $validated['admin_note'] ?? null,
                    'reviewed_by' => null,
                    'reviewed_at' => null,
                ]);

                return;
            }

            $report->update([
                'status' => $validated['status'],
                'admin_note' => $validated['admin_note'] ?? null,
                'reviewed_by' => $admin?->id,
                'reviewed_at' => now(),
            ]);

            $targetStatus = $validated['job_verification_status'] ?? null;

            if ($targetStatus === null && $validated['status'] === 'confirmed') {
                $targetStatus = 'suspect';
            }

            if ($targetStatus !== null && $report->job) {
                AdminApiController::applyVerification($report->job, $targetStatus, $admin?->id);
            }
        });

        return response()->json([
            'report' => $report->fresh()->load([
                'job:id,title,company,location,job_type,source_id,source_url,status,verification_status',
                'job.source:id,name',
                'user:id,name,email',
                'reviewer:id,name',
            ]),
        ]);
    }
}
