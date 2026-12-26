<?php

namespace App\Services\Scrapers;

use App\Models\Source;
use Symfony\Component\DomCrawler\Crawler;

class FreyaConnectScraper extends BaseHtmlScraper
{
    public function scrape(Source $source): array
    {
        $crawler = $this->fetchCrawler($source->base_url);
        $items = [];
        $seen = [];

        $crawler->filter('a.fx-home-offer-card')->each(function (Crawler $card) use (&$items, &$seen, $source) {
            $url = $this->absoluteUrl((string) $card->attr('href'), $source->base_url);
            if (! $url || isset($seen[$url])) {
                return;
            }

            $title = $this->firstText($card, 'h2');
            if (! $title) {
                return;
            }

            $jobType = null;
            $card->filter('.v4-chip')->each(function (Crawler $chip) use (&$jobType) {
                if ($jobType !== null) {
                    return;
                }
                $text = $this->nodeText($chip);
                if (preg_match('/\b(CDI|CDD|Stage|Stages|Freelance|Intérim|Alternance)\b/ui', $text)) {
                    $jobType = $text;
                }
            });

            $location = 'Togo';
            $category = null;
            $locationText = $this->firstText($card, '.fx-home-offer-loc');
            if ($locationText) {
                $parts = array_values(array_filter(
                    array_map('trim', explode('·', $locationText)),
                    fn (string $part) => $part !== ''
                ));
                if (count($parts) >= 2) {
                    $location = $parts[0];
                    $category = $parts[count($parts) - 1];
                } elseif (count($parts) === 1) {
                    $location = $parts[0];
                }
            }

            $seen[$url] = true;
            $items[] = [
                'title' => $title,
                'company' => null,
                'location' => $location,
                'job_type' => $jobType,
                'category' => $category,
                'summary' => $this->firstText($card, '.fx-home-offer-excerpt') ?? '',
                'source_url' => $url,
                'published_at' => null,
            ];
        });

        return array_slice($items, 0, 40);
    }
}
