<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\JobListing;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;

class ObservatoryController extends Controller
{
    private const LIST_THRESHOLD = 3;

    private const CONTRACT_THRESHOLD = 2;

    private const MONTH_LABELS = [
        1 => 'Janv.',
        2 => 'Févr.',
        3 => 'Mars',
        4 => 'Avr.',
        5 => 'Mai',
        6 => 'Juin',
        7 => 'Juil.',
        8 => 'Août',
        9 => 'Sept.',
        10 => 'Oct.',
        11 => 'Nov.',
        12 => 'Déc.',
    ];

    public function overview(): JsonResponse
    {
        $stats = JobListing::query()
            ->where('status', 'active')
            ->selectRaw('count(*) as total, max(updated_at) as last_update, max(created_at) as last_created, max(published_at) as last_published')
            ->first();

        $fingerprint = implode('|', [
            $stats->total ?? 0,
            (string) ($stats->last_update ?? ''),
            (string) ($stats->last_created ?? ''),
            (string) ($stats->last_published ?? ''),
        ]);

        $data = Cache::remember('observatory:'.sha1($fingerprint), now()->addHour(), fn () => $this->build());

        return response()->json($data);
    }

    /**
     * @return array<string, mixed>
     */
    private function build(): array
    {
        $jobs = JobListing::query()
            ->where('status', 'active')
            ->get([
                'id',
                'company',
                'location',
                'job_type',
                'category',
                'verification_status',
                'published_at',
                'created_at',
            ]);

        $active = $jobs->count();

        $sectors = $this->rank($jobs, 'category', self::LIST_THRESHOLD, 10, $active);
        $cities = $this->rank($jobs, 'location', self::LIST_THRESHOLD, 10, $active);
        $contracts = $this->rank($jobs, 'job_type', self::CONTRACT_THRESHOLD, 10, $active);
        $recruiters = $this->rank($jobs, 'company', self::LIST_THRESHOLD, 8, $active);

        $start = Carbon::now()->startOfMonth()->subMonths(11);
        $buckets = [];
        for ($i = 0; $i < 12; $i++) {
            $month = $start->copy()->addMonths($i);
            $buckets[$month->format('Y-m')] = [
                'month' => $month->format('Y-m'),
                'label' => self::MONTH_LABELS[$month->month].' '.$month->format('y'),
                'count' => 0,
            ];
        }

        foreach ($jobs as $job) {
            $date = $job->published_at ?? $job->created_at;
            if (! $date) {
                continue;
            }
            $key = $date->format('Y-m');
            if (isset($buckets[$key])) {
                $buckets[$key]['count']++;
            }
        }

        $monthly = array_values($buckets);
        $current = end($monthly)['count'] ?? 0;
        $previous = count($monthly) > 1 ? $monthly[count($monthly) - 2]['count'] : 0;

        return [
            'generated_at' => now()->toIso8601String(),
            'thresholds' => [
                'lists' => self::LIST_THRESHOLD,
                'contracts' => self::CONTRACT_THRESHOLD,
            ],
            'totals' => [
                'active_jobs' => $active,
                'verified_jobs' => $jobs->where('verification_status', 'verified')->count(),
                'companies' => $this->distinctCount($jobs, 'company'),
                'cities' => $this->distinctCount($jobs, 'location'),
                'sectors' => $this->distinctCount($jobs, 'category'),
                'new_this_week' => $jobs->filter(
                    fn (JobListing $job) => $job->created_at && $job->created_at->gte(now()->subDays(7))
                )->count(),
            ],
            'sectors' => $sectors,
            'cities' => $cities,
            'contracts' => $contracts,
            'top_recruiters' => $recruiters,
            'monthly' => $monthly,
            'trend' => [
                'current_month' => $current,
                'previous_month' => $previous,
            ],
        ];
    }

    /**
     * @return array<int, array{label: string, count: int, share: int}>
     */
    private function rank(Collection $jobs, string $field, int $threshold, int $limit, int $total): array
    {
        $rows = $jobs
            ->map(fn (JobListing $job) => trim((string) ($job->{$field} ?? '')))
            ->filter(fn (string $value) => $value !== '')
            ->countBy()
            ->filter(fn (int $count) => $count >= $threshold)
            ->map(fn (int $count, string $label) => [
                'label' => $label,
                'count' => $count,
                'share' => $total > 0 ? (int) round(($count / $total) * 100) : 0,
            ])
            ->values()
            ->all();

        usort($rows, function (array $a, array $b): int {
            return $b['count'] <=> $a['count'] ?: strcmp($a['label'], $b['label']);
        });

        return array_slice($rows, 0, $limit);
    }

    private function distinctCount(Collection $jobs, string $field): int
    {
        return $jobs
            ->map(fn (JobListing $job) => trim((string) ($job->{$field} ?? '')))
            ->filter(fn (string $value) => $value !== '')
            ->unique()
            ->count();
    }
}
