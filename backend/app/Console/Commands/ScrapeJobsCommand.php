<?php

namespace App\Console\Commands;

use App\Models\Source;
use App\Services\ScraperManager;
use Illuminate\Console\Command;

class ScrapeJobsCommand extends Command
{
    protected $signature = 'jobs:scrape {--source= : ID or name of a specific source to scrape}';

    protected $description = 'Scrape active job sources and log the results';

    public function handle(ScraperManager $manager): int
    {
        $sourceOption = $this->option('source');

        $query = Source::query();
        if ($sourceOption !== null) {
            $query->where('id', $sourceOption)->orWhere('name', $sourceOption);
        } else {
            $query->where('is_active', true);
        }

        $sources = $query->get();

        if ($sources->isEmpty()) {
            $this->warn('No matching active sources found.');
            return self::SUCCESS;
        }

        foreach ($sources as $source) {
            $log = $manager->scrapeSource($source);

            if ($log->status === 'success') {
                $this->info("[{$source->name}] Found: {$log->items_found}, Created: {$log->items_created}");
            } else {
                $this->error("[{$source->name}] Failed: {$log->error_message}");
            }
        }

        return self::SUCCESS;
    }
}
