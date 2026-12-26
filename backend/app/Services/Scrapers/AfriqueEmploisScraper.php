<?php

namespace App\Services\Scrapers;

use App\Models\Source;
use Symfony\Component\DomCrawler\Crawler;

class AfriqueEmploisScraper extends BaseHtmlScraper
{
    public function scrape(Source $source): array
    {
        $crawler = $this->fetchCrawler($source->base_url);
        $items = [];
        $seen = [];

        $crawler->filter('#posts-container article')->each(function (Crawler $card) use (&$items, &$seen, $source) {
            $link = $this->firstNode($card, 'a[href*="/post/"]');
            if (! $link) {
                return;
            }

            $url = $this->absoluteUrl((string) $link->attr('href'), $source->base_url);
            if (! $url || isset($seen[$url])) {
                return;
            }

            $title = $this->firstText($card, 'h3');
            if (! $title) {
                return;
            }

            $seen[$url] = true;
            $items[] = [
                'title' => $title,
                'company' => null,
                'location' => 'Togo',
                'job_type' => null,
                'category' => null,
                'summary' => '',
                'source_url' => $url,
                'published_at' => null,
                'deadline_at' => $this->parseFrenchDate($this->nodeText($card)),
            ];
        });

        return array_slice($items, 0, 40);
    }
}
