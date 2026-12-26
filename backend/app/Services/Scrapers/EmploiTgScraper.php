<?php

namespace App\Services\Scrapers;

use App\Models\Source;
use Symfony\Component\DomCrawler\Crawler;

class EmploiTgScraper extends BaseHtmlScraper
{
    public function scrape(Source $source): array
    {
        $crawler = $this->fetchCrawler($source->base_url);
        $items = [];
        $seen = [];

        $crawler->filter('.card-job')->each(function (Crawler $card) use (&$items, &$seen, $source) {
            $link = $this->firstNode($card, 'h3 a');
            if (! $link) {
                return;
            }

            $url = $this->absoluteUrl((string) $link->attr('href'), $source->base_url);
            if (! $url || isset($seen[$url])) {
                return;
            }

            $title = $this->nodeText($link) ?: trim((string) $link->attr('title'));
            if ($title === '') {
                return;
            }

            $time = $this->firstNode($card, 'time');
            $publishedAt = $time
                ? ($time->attr('datetime') ?: $this->parseFrenchDate($this->nodeText($time)))
                : null;

            $seen[$url] = true;
            $items[] = [
                'title' => $title,
                'company' => $this->firstText($card, '.card-job-company'),
                'location' => $this->listValue($card, 'Région') ?? 'Togo',
                'job_type' => $this->listValue($card, 'Contrat'),
                'category' => null,
                'summary' => $this->firstText($card, '.card-job-description p') ?? '',
                'source_url' => $url,
                'published_at' => $publishedAt,
            ];
        });

        return array_slice($items, 0, 30);
    }

    private function listValue(Crawler $card, string $label): ?string
    {
        $value = null;

        $card->filter('li')->each(function (Crawler $item) use ($label, &$value) {
            if ($value !== null) {
                return;
            }

            $text = $this->nodeText($item);
            if (mb_stripos($text, $label) === false) {
                return;
            }

            $strong = $this->firstText($item, 'strong');
            if ($strong) {
                $value = $strong;
            }
        });

        return $value;
    }
}
