<?php

namespace App\Jobs;

use App\Models\Source;
use App\Services\ScraperManager;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class ScrapeSourceJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 1;

    public int $timeout = 120;

    public function __construct(public int $sourceId)
    {
    }

    public function handle(ScraperManager $manager): void
    {
        $source = Source::find($this->sourceId);
        if (! $source) {
            return;
        }

        $manager->scrapeSource($source);
    }
}
