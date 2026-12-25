<?php

namespace App\Http\Controllers;

use App\Models\Article;
use App\Models\JobListing;
use App\Models\SiteSetting;
use Illuminate\Http\Response;

class SeoController extends Controller
{
    private function frontendBase(): string
    {
        return rtrim((string) (config('app.frontend_url') ?: config('app.url')), '/');
    }

    private function siteName(): string
    {
        return trim((string) SiteSetting::query()->where('key', 'site_name')->value('value')) ?: 'Kekeli Emploi';
    }

    public function sitemap(): Response
    {
        $base = $this->frontendBase();

        $urls = [
            ['loc' => $base.'/', 'changefreq' => 'daily', 'priority' => '1.0', 'lastmod' => now()->toAtomString()],
            ['loc' => $base.'/offres', 'changefreq' => 'hourly', 'priority' => '0.9', 'lastmod' => now()->toAtomString()],
            ['loc' => $base.'/observatoire', 'changefreq' => 'daily', 'priority' => '0.8', 'lastmod' => now()->toAtomString()],
            ['loc' => $base.'/conseils', 'changefreq' => 'daily', 'priority' => '0.8', 'lastmod' => now()->toAtomString()],
        ];

        JobListing::query()
            ->where('status', 'active')
            ->orderByDesc('published_at')
            ->limit(5000)
            ->get(['id', 'updated_at'])
            ->each(function ($job) use (&$urls, $base) {
                $urls[] = [
                    'loc' => $base.'/offres/'.$job->id,
                    'changefreq' => 'daily',
                    'priority' => '0.7',
                    'lastmod' => $job->updated_at?->toAtomString() ?? now()->toAtomString(),
                ];
            });

        Article::query()
            ->published()
            ->orderByDesc('published_at')
            ->limit(2000)
            ->get(['slug', 'updated_at'])
            ->each(function ($article) use (&$urls, $base) {
                $urls[] = [
                    'loc' => $base.'/conseils/'.$article->slug,
                    'changefreq' => 'weekly',
                    'priority' => '0.6',
                    'lastmod' => $article->updated_at?->toAtomString() ?? now()->toAtomString(),
                ];
            });

        $xml = view('seo.sitemap', ['urls' => $urls])->render();

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8']);
    }

    public function robots(): Response
    {
        $base = $this->frontendBase();
        $custom = SiteSetting::query()->where('key', 'robots_txt')->value('value');

        $content = trim((string) $custom) !== ''
            ? $custom
            : "User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: {$base}/sitemap.xml\n";

        return response($content, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    public function shareJob(JobListing $job): Response
    {
        $base = $this->frontendBase();
        $siteName = $this->siteName();
        $title = $job->title.($job->company ? ' — '.$job->company : '').' | '.$siteName;
        $description = $job->summary ?: 'Offre d\'emploi ou de stage au Togo.';
        $verificationNote = match ($job->verification_status) {
            'verified' => 'Annonce vérifiée par l’équipe.',
            'suspect' => 'Annonce signalée : prudence.',
            default => '',
        };
        if ($verificationNote !== '') {
            $description = $verificationNote.' '.$description;
        }
        $url = $base.'/offres/'.$job->id;

        return response()->view('seo.share', [
            'siteName' => $siteName,
            'title' => $title,
            'description' => $description,
            'url' => $url,
            'canonical' => $url,
            'image' => SiteSetting::query()->where('key', 'og_image')->value('value'),
            'redirectTo' => $url,
            'type' => 'article',
        ], 200);
    }

    public function shareArticle(string $slug): Response
    {
        $article = Article::query()->published()->with('author')->where('slug', $slug)->firstOrFail();
        $base = $this->frontendBase();
        $siteName = $this->siteName();
        $url = $base.'/conseils/'.$article->slug;

        return response()->view('seo.share', [
            'siteName' => $siteName,
            'title' => ($article->meta_title ?: $article->title).' | '.$siteName,
            'description' => $article->meta_description ?: ($article->excerpt ?: 'Conseils carrière et emploi au Togo.'),
            'url' => $url,
            'canonical' => $url,
            'image' => $article->og_image ?: $article->cover_image,
            'redirectTo' => $url,
            'type' => 'article',
        ], 200);
    }
}
