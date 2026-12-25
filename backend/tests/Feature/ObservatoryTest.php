<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\JobListing;
use App\Models\Source;
use Database\Seeders\ArticleCategorySeeder;
use Database\Seeders\ArticleSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

class ObservatoryTest extends TestCase
{
    use RefreshDatabase;

    private function makeJob(array $overrides = []): JobListing
    {
        static $counter = 0;
        $counter++;

        $source = Source::firstOrCreate(
            ['name' => 'Source Test'],
            ['base_url' => 'https://example.com', 'scraper_type' => 'mock', 'is_active' => true]
        );

        return JobListing::create(array_merge([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'obs-job-'.$counter),
            'title' => 'Poste '.$counter,
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'CDI',
            'category' => 'Informatique',
            'source_url' => 'https://example.com/job/'.$counter,
            'published_at' => now(),
            'status' => 'active',
        ], $overrides));
    }

    public function test_observatory_exposes_aggregates_respecting_minimum_thresholds(): void
    {
        Cache::flush();

        collect(range(1, 4))->each(function (int $i) {
            $this->makeJob([
                'title' => 'Développeur '.$i,
                'verification_status' => $i <= 2 ? 'verified' : 'unverified',
            ]);
        });
        $this->makeJob([
            'title' => 'Assistant comptable',
            'company' => 'Solo SARL',
            'location' => 'Kara',
            'job_type' => 'Stage',
            'category' => 'Finance',
        ]);
        $this->makeJob([
            'title' => 'Offre expirée',
            'status' => 'expired',
        ]);

        $response = $this->getJson('/api/observatory')
            ->assertOk()
            ->assertJsonPath('totals.active_jobs', 5)
            ->assertJsonPath('totals.verified_jobs', 2)
            ->assertJsonPath('totals.companies', 2)
            ->assertJsonPath('totals.cities', 2)
            ->assertJsonPath('totals.sectors', 2)
            ->assertJsonCount(12, 'monthly')
            ->assertJsonPath('thresholds.lists', 3)
            ->assertJsonPath('thresholds.contracts', 2);

        $sectors = $response->json('sectors');
        $this->assertCount(1, $sectors);
        $this->assertSame('Informatique', $sectors[0]['label']);
        $this->assertSame(4, $sectors[0]['count']);
        $this->assertSame(80, $sectors[0]['share']);

        $cities = $response->json('cities');
        $this->assertCount(1, $cities);
        $this->assertSame('Lomé', $cities[0]['label']);
        $this->assertSame(4, $cities[0]['count']);

        $contracts = $response->json('contracts');
        $this->assertCount(1, $contracts);
        $this->assertSame('CDI', $contracts[0]['label']);
        $this->assertSame(4, $contracts[0]['count']);

        $recruiters = $response->json('top_recruiters');
        $this->assertCount(1, $recruiters);
        $this->assertSame('TogoTech', $recruiters[0]['label']);
        $this->assertSame(4, $recruiters[0]['count']);

        $monthly = $response->json('monthly');
        $this->assertSame(now()->format('Y-m'), $monthly[11]['month']);
        $this->assertSame(5, $monthly[11]['count']);
        $this->assertSame(5, $response->json('trend.current_month'));
    }

    public function test_observatory_response_is_cached_until_data_changes(): void
    {
        Cache::flush();

        collect(range(1, 3))->each(fn () => $this->makeJob());

        $first = $this->getJson('/api/observatory')->assertOk();
        $this->assertSame('TogoTech', $first->json('top_recruiters.0.label'));

        // Modification directe en base sans changer le fingerprint (ni count ni updated_at).
        JobListing::query()->update(['company' => 'Nouvelle Société']);

        $second = $this->getJson('/api/observatory')->assertOk();
        $this->assertSame('TogoTech', $second->json('top_recruiters.0.label'));

        Cache::flush();
        $third = $this->getJson('/api/observatory')->assertOk();
        $this->assertSame('Nouvelle Société', $third->json('top_recruiters.0.label'));

        $this->makeJob();
        $fourth = $this->getJson('/api/observatory')->assertOk();
        $this->assertSame(4, $fourth->json('totals.active_jobs'));
    }

    public function test_barometer_article_and_observatory_category_are_seeded_idempotently(): void
    {
        $this->seed(ArticleCategorySeeder::class);
        $this->seed(ArticleCategorySeeder::class);
        $this->seed(ArticleSeeder::class);
        $this->seed(ArticleSeeder::class);

        $this->assertSame(7, ArticleCategory::count());
        $category = ArticleCategory::where('name', 'Observatoire')->firstOrFail();
        $article = Article::where('slug', 'barometre-emploi-togo-mois')->firstOrFail();

        $this->assertSame($category->id, $article->category_id);
        $this->assertSame('published', $article->status);
        $this->assertTrue((bool) $article->is_published);
        $this->assertSame(6, Article::count());
    }
}
