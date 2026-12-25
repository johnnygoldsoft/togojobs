<?php

namespace App\Services\Scrapers;

use App\Contracts\JobScraperInterface;
use App\Models\Source;
use Illuminate\Support\Facades\Http;
use RuntimeException;
use Symfony\Component\DomCrawler\Crawler;

class HtmlScraper implements JobScraperInterface
{
    /**
     * Only follow links that point to an individual job/stage detail page,
     * e.g. /offres/responsable-ressources-humaines.
     */
    private const DETAIL_PATH_PATTERN = '~/(offres?|emplois?|jobs?|stages?|postes?|vacances?)/([^/?#]+)~i';

    private const GENERIC_ANCHOR_PATTERN = '/^(voir|lire|postuler|d[ée]tails?|en savoir|consulter|plus d|cliquer)/iu';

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
            $url = $this->absoluteUrl($href, $source->base_url);
            if (! $url) {
                return;
            }

            $path = (string) (parse_url($url, PHP_URL_PATH) ?? '');
            if (! preg_match(self::DETAIL_PATH_PATTERN, $path, $matches)) {
                return;
            }

            $slug = $matches[2];
            // Ignore detail links that are actually just a section root like /offres/
            if ($slug === '' || in_array(strtolower($slug), ['page', 'index'], true)) {
                return;
            }
            if (isset($seen[$url])) {
                return;
            }

            $anchorText = trim(preg_replace('/\s+/u', ' ', $node->text('')));
            $title = $this->resolveTitle($anchorText, $slug);
            if ($title === '' || mb_strlen($title) > 220) {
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

    private function resolveTitle(string $anchorText, string $slug): string
    {
        $clean = trim(preg_replace('/\s*\(nouvel onglet\)\s*/iu', '', $anchorText) ?? '');

        if (
            $clean === '' ||
            mb_strlen($clean) < 8 ||
            preg_match(self::GENERIC_ANCHOR_PATTERN, $clean) === 1
        ) {
            $slug = rawurldecode($slug);
            $slug = preg_replace('/-\d+$/', '', $slug) ?? $slug;
            $clean = ucfirst(mb_strtolower(str_replace(['-', '_'], ' ', $slug)));
        }

        return trim($clean);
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
