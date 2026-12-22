<?php

namespace App\Console\Commands;

use App\Models\JobListing;
use Illuminate\Console\Command;

class ExpireJobsCommand extends Command
{
    protected $signature = 'jobs:expire';

    protected $description = 'Mark active job listings whose deadline has passed as expired';

    public function handle(): int
    {
        $count = JobListing::query()
            ->where('status', 'active')
            ->whereNotNull('deadline_at')
            ->where('deadline_at', '<', now())
            ->update(['status' => 'expired']);

        $this->info("Expired {$count} job listing(s).");

        return self::SUCCESS;
    }
}
