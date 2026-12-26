<?php

namespace App\Services\Scrapers;

use App\Contracts\JobScraperInterface;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;
use Symfony\Component\DomCrawler\Crawler;
use Throwable;

abstract class BaseHtmlScraper implements JobScraperInterface
{
    protected const USER_AGENT = 'Mozilla/5.0 (compatible; KekeliEmploiBot/1.0; +https://kekeliemploi.tg)';

    protected function fetchCrawler(string $url): Crawler
    {
        $response = Http::timeout(25)
            ->withHeaders([
                'User-Agent' => self::USER_AGENT,
                'Accept' => 'text/html,application/xhtml+xml',
            ])
            ->get($url);

        if (! $response->successful()) {
            throw new RuntimeException("HTTP {$response->status()} fetching HTML from {$url}");
        }

        return new Crawler($response->body(), $url);
    }

    protected function firstNode(Crawler $scope, string $selector): ?Crawler
    {
        try {
            $nodes = $scope->filter($selector);
        } catch (Throwable) {
            return null;
        }

        return $nodes->count() > 0 ? $nodes->first() : null;
    }

    protected function nodeText(?Crawler $node): string
    {
        if (! $node) {
            return '';
        }

        return trim((string) preg_replace('/\s+/u', ' ', (string) $node->text('')));
    }

    protected function firstText(Crawler $scope, string $selector): ?string
    {
        $text = $this->nodeText($this->firstNode($scope, $selector));

        return $text !== '' ? $text : null;
    }

    protected function absoluteUrl(string $href, string $baseUrl): ?string
    {
        $href = trim($href);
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

    /**
     * Parse French textual dates ("25 décembre 2026", "25 janv. 2027")
     * and numeric dates ("25.12.2026", "2026-12-25") into Y-m-d.
     */
    protected function parseFrenchDate(?string $value): ?string
    {
        if (! $value) {
            return null;
        }

        $months = [
            'janvier' => 1, 'janv' => 1, 'jan' => 1,
            'fevrier' => 2, 'fevr' => 2, 'fev' => 2,
            'mars' => 3,
            'avril' => 4, 'avr' => 4,
            'mai' => 5,
            'juin' => 6,
            'juillet' => 7, 'juil' => 7,
            'aout' => 8,
            'septembre' => 9, 'sept' => 9,
            'octobre' => 10, 'oct' => 10,
            'novembre' => 11, 'nov' => 11,
            'decembre' => 12, 'dec' => 12,
        ];

        $normalized = mb_strtolower($value);
        if (preg_match('/(\d{1,2})\s+([a-zà-ÿ]+)\.?\s+(\d{4})/u', $normalized, $matches)) {
            $key = rtrim(Str::ascii($matches[2]), '.');
            $month = $months[$key] ?? null;
            $day = (int) $matches[1];
            $year = (int) $matches[3];
            if ($month !== null && checkdate($month, $day, $year)) {
                return sprintf('%04d-%02d-%02d', $year, $month, $day);
            }
        }

        if (preg_match('/(\d{4})-(\d{2})-(\d{2})/', $value, $matches)) {
            if (checkdate((int) $matches[2], (int) $matches[3], (int) $matches[1])) {
                return sprintf('%04d-%02d-%02d', (int) $matches[1], (int) $matches[2], (int) $matches[3]);
            }
        }

        if (preg_match('/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})\b/', $value, $matches)) {
            $day = (int) $matches[1];
            $month = (int) $matches[2];
            $year = (int) $matches[3];
            if (checkdate($month, $day, $year)) {
                return sprintf('%04d-%02d-%02d', $year, $month, $day);
            }
        }

        return null;
    }
}
