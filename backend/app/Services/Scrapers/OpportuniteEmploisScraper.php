<?php

namespace App\Services\Scrapers;

use App\Models\Source;
use Illuminate\Support\Str;
use Symfony\Component\DomCrawler\Crawler;

class OpportuniteEmploisScraper extends BaseHtmlScraper
{
    public function scrape(Source $source): array
    {
        $crawler = $this->fetchCrawler($source->base_url);
        $items = [];
        $seen = [];

        $crawler->filter('article.card')->each(function (Crawler $card) use (&$items, &$seen, $source) {
            $link = $this->firstNode($card, 'h2 a');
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

            $meta = [];
            $card->filter('.meta span')->each(function (Crawler $span) use (&$meta) {
                $text = $this->nodeText($span);
                if (preg_match('/^([^:]+)\s*:\s*(.+)$/u', $text, $matches)) {
                    $meta[mb_strtolower(trim($matches[1]))] = trim($matches[2]);
                }
            });

            $location = 'Togo';
            $country = $meta['pays'] ?? null;
            if ($country) {
                if (preg_match('/\(([^)]+)\)/u', $country, $matches)) {
                    $location = trim($matches[1]);
                } else {
                    $location = Str::limit($country, 120, '');
                }
            }

            $foot = $this->firstNode($card, '.foot');

            $seen[$url] = true;
            $items[] = [
                'title' => $title,
                'company' => $meta['organisme'] ?? null,
                'location' => $location,
                'job_type' => $meta['contrat'] ?? null,
                'category' => null,
                'summary' => trim((string) $card->attr('data-text')),
                'source_url' => $url,
                'published_at' => null,
                'deadline_at' => $foot ? $this->parseFrenchDate($this->nodeText($foot)) : null,
            ];
        });

        return array_slice($items, 0, 40);
    }
}
