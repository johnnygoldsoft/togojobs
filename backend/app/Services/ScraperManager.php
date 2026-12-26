<?php

namespace App\Services;

use App\Contracts\JobScraperInterface;
use App\Models\JobListing;
use App\Models\ScrapeLog;
use App\Models\Source;
use App\Services\Scrapers\AfriqueEmploisScraper;
use App\Services\Scrapers\EmploiTgScraper;
use App\Services\Scrapers\FreyaConnectScraper;
use App\Services\Scrapers\HtmlScraper;
use App\Services\Scrapers\JaxeTalentsScraper;
use App\Services\Scrapers\MockScraper;
use App\Services\Scrapers\OpportuniteEmploisScraper;
use App\Services\Scrapers\RssScraper;
use InvalidArgumentException;
use Throwable;

class ScraperManager
{
    public const TYPES = [
        'mock',
        'rss',
        'html',
        'emploi_tg',
        'opportunite_emplois',
        'freya_connect',
        'jaxe_talents',
        'afrique_emplois',
    ];

    public function __construct(
        private readonly JobNormalizer $normalizer,
        private readonly TelegramNotifier $telegramNotifier,
    ) {}

    public function resolveScraper(Source $source): JobScraperInterface
    {
        return match ($source->scraper_type) {
            'mock' => app(MockScraper::class),
            'rss' => app(RssScraper::class),
            'html' => app(HtmlScraper::class),
            'emploi_tg' => app(EmploiTgScraper::class),
            'opportunite_emplois' => app(OpportuniteEmploisScraper::class),
            'freya_connect' => app(FreyaConnectScraper::class),
            'jaxe_talents' => app(JaxeTalentsScraper::class),
            'afrique_emplois' => app(AfriqueEmploisScraper::class),
            default => throw new InvalidArgumentException("Unsupported scraper type: {$source->scraper_type}"),
        };
    }

    public function scrapeSource(Source $source): ScrapeLog
    {
        $found = 0;
        $created = 0;

        try {
            $scraper = $this->resolveScraper($source);
            $rawItems = $scraper->scrape($source);
            $found = count($rawItems);

            foreach ($rawItems as $rawItem) {
                $normalized = $this->normalizer->normalize($rawItem);

                if ($normalized['title'] === '' || $normalized['source_url'] === '') {
                    continue;
                }

                $listing = JobListing::firstOrCreate(
                    ['external_hash' => $normalized['external_hash']],
                    array_merge($normalized, ['source_id' => $source->id])
                );

                if ($listing->wasRecentlyCreated) {
                    $created++;
                    $this->telegramNotifier->notifyNewJob($listing);
                }
            }

            $source->update(['last_scraped_at' => now()]);

            return ScrapeLog::create([
                'source_id' => $source->id,
                'status' => 'success',
                'items_found' => $found,
                'items_created' => $created,
                'executed_at' => now(),
            ]);
        } catch (Throwable $e) {
            return ScrapeLog::create([
                'source_id' => $source->id,
                'status' => 'failed',
                'items_found' => $found,
                'items_created' => $created,
                'error_message' => $e->getMessage(),
                'executed_at' => now(),
            ]);
        }
    }
}
