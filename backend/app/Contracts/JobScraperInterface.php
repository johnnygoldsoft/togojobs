<?php

namespace App\Contracts;

use App\Models\Source;

interface JobScraperInterface
{
    /**
     * Scrape raw job listings from the given source.
     *
     * @return array<int, array<string, mixed>>
     */
    public function scrape(Source $source): array;
}
