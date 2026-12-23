<?php

namespace App\Services;

use Carbon\Carbon;
use Illuminate\Support\Str;

class JobNormalizer
{
    /**
     * Normalize a raw scraped job array into database-ready attributes.
     *
     * @param  array<string, mixed>  $raw
     * @return array<string, mixed>
     */
    public function normalize(array $raw): array
    {
        $title = $this->cleanText($raw['title'] ?? '');
        $company = $this->cleanText($raw['company'] ?? '') ?: null;
        $sourceUrl = trim((string) ($raw['source_url'] ?? ''));

        return [
            'external_hash' => $this->generateHash($sourceUrl, $title, $company),
            'title' => $title,
            'company' => $company,
            'location' => $this->cleanText($raw['location'] ?? '') ?: 'Lomé',
            'job_type' => $this->detectJobType($raw['job_type'] ?? null, $title, $raw['summary'] ?? ''),
            'category' => $this->detectCategory($raw['category'] ?? null, $title, $raw['summary'] ?? ''),
            'summary' => Str::limit($this->cleanText($raw['summary'] ?? ''), 500),
            'source_url' => $sourceUrl,
            'published_at' => $this->parseDate($raw['published_at'] ?? null) ?? now(),
            'deadline_at' => $this->parseDate($raw['deadline_at'] ?? null),
            'status' => 'active',
        ];
    }

    public function generateHash(string $sourceUrl, string $title, ?string $company): string
    {
        $key = $sourceUrl !== ''
            ? mb_strtolower(trim($sourceUrl))
            : mb_strtolower(trim($title) . '|' . trim((string) $company));

        return hash('sha256', $key);
    }

    public function detectJobType(?string $explicitType, string $title, string $summary = ''): string
    {
        $haystack = mb_strtolower(trim(($explicitType ?? '') . ' ' . $title . ' ' . $summary));

        return match (true) {
            str_contains($haystack, 'stage') || str_contains($haystack, 'stagiaire') => 'Stage',
            str_contains($haystack, 'cdi') => 'CDI',
            str_contains($haystack, 'cdd') => 'CDD',
            str_contains($haystack, 'freelance') || str_contains($haystack, 'consultant') => 'Freelance',
            default => 'Autre',
        };
    }

    public function detectCategory(?string $explicitCategory, string $title, string $summary = ''): string
    {
        $haystack = mb_strtolower(trim(($explicitCategory ?? '') . ' ' . $title . ' ' . $summary));

        return match (true) {
            preg_match('/(développeur|developer|informatique|data|logiciel|réseau|web|\bit\b|tech|ict)/u', $haystack) === 1 => 'Informatique & Tech',
            preg_match('/(comptable|finance|audit|banque|trésorerie|fiscal|économ)/u', $haystack) === 1 => 'Finance & Comptabilité',
            preg_match('/(marketing|communication|community|commercial|vente|digital)/u', $haystack) === 1 => 'Marketing & Communication',
            preg_match('/(santé|médical|infirmier|humanitaire|nutrition|protection|unicef|health|wash|child)/u', $haystack) === 1 => 'Santé & Humanitaire',
            preg_match('/(ressources humaines|\brh\b|assistant|secrétaire|administratif|juriste|management|officer)/u', $haystack) === 1 => 'Administration & RH',
            preg_match('/(logistique|transport|chauffeur|génie civil|btp|ingénieur|maintenance|supply)/u', $haystack) === 1 => 'Logistique & BTP',
            default => 'Autre',
        };
    }

    public function cleanText(?string $text): string
    {
        if ($text === null) {
            return '';
        }

        $plain = strip_tags($text);
        $plain = html_entity_decode($plain, ENT_QUOTES | ENT_HTML5, 'UTF-8');

        return trim((string) preg_replace('/\s+/u', ' ', $plain));
    }

    private function parseDate(mixed $value): ?Carbon
    {
        if (empty($value)) {
            return null;
        }

        if ($value instanceof Carbon) {
            return $value;
        }

        try {
            return Carbon::parse((string) $value);
        } catch (\Throwable) {
            return null;
        }
    }
}
