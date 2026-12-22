<?php

namespace Tests\Feature;

use App\Models\JobListing;
use App\Models\Source;
use App\Services\ScraperManager;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class TogoJobsTest extends TestCase
{
    use RefreshDatabase;

    public function test_scraper_deduplicates_job_listings(): void
    {
        $source = Source::create([
            'name' => 'Mock TogoJobs',
            'base_url' => 'https://togojobs.local/mock',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);

        $manager = app(ScraperManager::class);

        $firstLog = $manager->scrapeSource($source);
        $this->assertSame('success', $firstLog->status);
        $this->assertSame(4, $firstLog->items_created);
        $this->assertDatabaseCount('job_listings', 4);

        $secondLog = $manager->scrapeSource($source);
        $this->assertSame('success', $secondLog->status);
        $this->assertSame(0, $secondLog->items_created);
        $this->assertDatabaseCount('job_listings', 4);
    }

    public function test_public_listing_filters_by_job_type_and_location(): void
    {
        $source = Source::create([
            'name' => 'Test Source',
            'base_url' => 'https://example.com',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);

        JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'job-1'),
            'title' => 'Stage Développeur Web',
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'Stage',
            'source_url' => 'https://example.com/1',
            'published_at' => now(),
            'status' => 'active',
        ]);

        JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'job-2'),
            'title' => 'Comptable Senior',
            'company' => 'KaraCorp',
            'location' => 'Kara',
            'job_type' => 'CDI',
            'source_url' => 'https://example.com/2',
            'published_at' => now(),
            'status' => 'active',
        ]);

        $response = $this->get('/?job_type=Stage&location=Lom%C3%A9');
        $response->assertStatus(200);
        $response->assertSee('Stage Développeur Web');
        $response->assertDontSee('Comptable Senior');
    }

    public function test_expire_command_marks_past_deadline_jobs_as_expired(): void
    {
        $source = Source::create([
            'name' => 'Test Source',
            'base_url' => 'https://example.com',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);

        $expiredJob = JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'expired-job'),
            'title' => 'Offre Expirée',
            'job_type' => 'CDD',
            'source_url' => 'https://example.com/expired',
            'deadline_at' => now()->subDay(),
            'status' => 'active',
        ]);

        $activeJob = JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'active-job'),
            'title' => 'Offre Active',
            'job_type' => 'CDI',
            'source_url' => 'https://example.com/active',
            'deadline_at' => now()->addDays(5),
            'status' => 'active',
        ]);

        $this->artisan('jobs:expire')->assertExitCode(0);

        $this->assertSame('expired', $expiredJob->fresh()->status);
        $this->assertSame('active', $activeJob->fresh()->status);
    }

    public function test_rss_feed_returns_valid_xml(): void
    {
        $response = $this->get('/feed');
        $response->assertStatus(200);
        $response->assertHeader('Content-Type', 'application/rss+xml; charset=UTF-8');
        $response->assertSee('<rss version="2.0">', false);
    }
}
