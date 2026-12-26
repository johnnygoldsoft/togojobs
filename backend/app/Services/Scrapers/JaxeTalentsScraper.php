<?php

namespace App\Services\Scrapers;

use App\Models\Source;
use Symfony\Component\DomCrawler\Crawler;

class JaxeTalentsScraper extends BaseHtmlScraper
{
    public function scrape(Source $source): array
    {
        $crawler = $this->fetchCrawler($source->base_url);
        $items = [];
        $seen = [];

        $crawler->filter('article.job-search-card')->each(function (Crawler $card) use (&$items, &$seen, $source) {
            $link = $this->firstNode($card, 'h3 a');
            if (! $link) {
                return;
            }

            $url = $this->absoluteUrl((string) $link->attr('href'), $source->base_url);
            if (! $url || isset($seen[$url])) {
                return;
            }

            $title = $this->nodeText($link);
            if ($title === '') {
                return;
            }

            $location = $this->nodeText($this->firstNode($card, 'h3 + p')) ?: 'Togo';
            $time = $this->firstNode($card, 'time');
            $deadline = $time
                ? ($time->attr('datetime') ?: $this->parseFrenchDate($this->nodeText($time)))
                : null;

            $seen[$url] = true;
            $items[] = [
                'title' => $title,
                'company' => null,
                'location' => $location,
                'job_type' => $this->firstText($card, '.eyebrow'),
                'category' => null,
                'summary' => '',
                'source_url' => $url,
                'published_at' => null,
                'deadline_at' => $deadline,
            ];
        });

        return array_slice($items, 0, 40);
    }
}
