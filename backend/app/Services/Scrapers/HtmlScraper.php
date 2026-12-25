<?php

namespace App\Services\Scrapers;

use App\Contracts\JobScraperInterface;
use App\Models\Source;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Symfony\Component\DomCrawler\Crawler;

class HtmlScraper implements JobScraperInterface
{
    private const LINK_PATTERN = '/(offre|emploi|job|stage|vacance|recrutement|poste|carriere|career)/i';

    public function scrape(Source $source): array
    {
        $response = Http::timeout(20)
            ->withHeaders(['User-Agent' => 'TogoJobsBot/1.0'])
            ->get($source->base_url);

        if (! $response->successful()) {
            throw new RuntimeException("HTTP {$response->status()} fetching HTML from {$source->base_url}");
        }

        $crawler = new Crawler($response->body(), $source->base_url);
        $seen = [];
        $items = [];

        $crawler->filter('a[href]')->each(function (Crawler $node) use (&$seen, &$items, $source) {
            $href = trim((string) $node->attr('href'));
            $title = trim(preg_replace('/\s+/u', ' ', $node->text('')));
            $url = $this->absoluteUrl($href, $source->base_url);

            if (! $url || mb_strlen($title) < 12 || mb_strlen($title) > 180) {
                return;
            }
            if (! preg_match(self::LINK_PATTERN, $href) && ! preg_match(self::LINK_PATTERN, $title)) {
                return;
            }
            if (isset($seen[$url])) {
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
                'published_at' => now()->toDateTimeString(),
            ];
        });

        return array_slice($items, 0, 60);
    }

    private function absoluteUrl(string $href, string $baseUrl): ?string
    {
        if ($href === '' || str_starts_with($href, '#') || str_starts_with($href, 'javascript:')) {
            return null;
        }

        if (preg_match('#^https?://#i', $href)) {
            return $href;
        }

        $parts = parse_url($baseUrl);
        if (! $parts || empty($parts['scheme']) || empty($parts['host'])) {
            return null;
        }

        $root = $parts['scheme'].'://'.$parts['host'].(isset($parts['port']) ? ':'.$parts['port'] : '');
        if (str_starts_with($href, '//')) {
            return $parts['scheme'].':'.$href;
        }
        if (str_starts_with($href, '/')) {
            return $root.$href;
        }

        $basePath = $parts['path'] ?? '/';
        $dir = rtrim(substr($basePath, 0, (int) strrpos($basePath, '/') + 1), '/');

        return $root.$dir.'/'.ltrim($href, '/');
    }
}
