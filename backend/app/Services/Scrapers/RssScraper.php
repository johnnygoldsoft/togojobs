<?php

namespace App\Services\Scrapers;

use App\Contracts\JobScraperInterface;
use App\Models\Source;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class RssScraper implements JobScraperInterface
{
    public function scrape(Source $source): array
    {
        $response = Http::timeout(15)
            ->withHeaders(['User-Agent' => 'TogoJobsBot/1.0'])
            ->get($source->base_url);

        if (! $response->successful()) {
            throw new RuntimeException("HTTP {$response->status()} fetching RSS from {$source->base_url}");
        }

        $xml = @simplexml_load_string($response->body(), 'SimpleXMLElement', LIBXML_NOCDATA);
        if ($xml === false || ! isset($xml->channel->item)) {
            throw new RuntimeException("Invalid RSS feed at {$source->base_url}");
        }

        $items = [];
        foreach ($xml->channel->item as $item) {
            $title = (string) $item->title;
            $link = (string) $item->link;
            $description = (string) $item->description;
            $pubDate = (string) $item->pubDate;
            $category = isset($item->category) ? (string) $item->category : null;

            $items[] = [
                'title' => $title,
                'company' => null,
                'location' => 'Togo',
                'category' => $category,
                'summary' => $description,
                'source_url' => $link,
                'published_at' => $pubDate ?: null,
            ];
        }

        return $items;
    }
}
