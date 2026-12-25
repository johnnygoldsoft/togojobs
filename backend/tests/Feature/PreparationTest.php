<?php

namespace Tests\Feature;

use App\Models\JobListing;
use App\Models\Source;
use App\Models\User;
use App\Services\KeywordExtractor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PreparationTest extends TestCase
{
    use RefreshDatabase;

    private function makeJob(array $overrides = []): JobListing
    {
        $source = Source::firstOrCreate(
            ['name' => 'Source Test'],
            ['base_url' => 'https://example.com', 'scraper_type' => 'mock', 'is_active' => true]
        );
        static $counter = 0;
        $counter++;

        return JobListing::create(array_merge([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'prep-job-'.$counter),
            'title' => 'Développeur Laravel PHP',
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'CDI',
            'category' => 'Informatique',
            'summary' => 'Maîtrise de Laravel, MySQL et Docker. Git apprécié. Anglais exigé.',
            'source_url' => 'https://example.com/job/'.$counter,
            'published_at' => now(),
            'status' => 'active',
        ], $overrides));
    }

    private function makeUser(array $overrides = []): User
    {
        return User::create(array_merge([
            'name' => 'Afi Kossi',
            'email' => 'candidat-'.uniqid().'@kekeli.test',
            'password' => Hash::make('password123'),
            'role' => 'user',
        ], $overrides));
    }

    public function test_keyword_extractor_handles_accents_stopwords_and_diagnostic(): void
    {
        $extractor = app(KeywordExtractor::class);

        $keywords = $extractor->keywords('Développeur Laravel avec expérience en gestion de projet et travail en équipe au Togo');
        $this->assertContains('développeur', $keywords);
        $this->assertContains('laravel', $keywords);
        $this->assertContains('gestion', $keywords);
        $this->assertContains('projet', $keywords);
        $this->assertNotContains('avec', $keywords);
        $this->assertNotContains('togo', $keywords);

        $job = $this->makeJob([
            'title' => 'Developpeur Laravel',
            'summary' => 'MySQL et Anglais.',
        ]);

        $diagnostic = $extractor->diagnose(['Développeur', 'LARAVEL', 'mysql'], $job);

        $this->assertContains('developpeur', $diagnostic['matched']);
        $this->assertContains('laravel', $diagnostic['matched']);
        $this->assertContains('mysql', $diagnostic['matched']);
        $this->assertContains('anglais', $diagnostic['missing']);
        $this->assertSame($diagnostic['matched_count'] + $diagnostic['missing_count'], $diagnostic['keywords_count']);
        $this->assertSame(3, $diagnostic['cv_keywords_count']);
        $this->assertGreaterThan(0, $extractor->matchScore(['developpeur', 'laravel', 'mysql'], $job));
    }

    public function test_preparation_endpoint_returns_diagnostic_checklist_and_letter_for_user_with_cv(): void
    {
        $user = $this->makeUser([
            'cv_path' => 'cvs/1/cv.pdf',
            'cv_keywords' => ['laravel', 'php', 'mysql', 'docker', 'git'],
        ]);
        $job = $this->makeJob();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson("/api/jobs/{$job->id}/preparation")
            ->assertOk()
            ->assertJsonPath('has_cv', true)
            ->assertJsonPath('diagnostic.cv_keywords_count', 5)
            ->assertJsonPath('job.id', $job->id)
            ->assertJsonCount(6, 'checklist');

        $diagnostic = $response->json('diagnostic');
        $this->assertContains('laravel', $diagnostic['matched']);
        $this->assertContains('mysql', $diagnostic['matched']);
        $this->assertContains('docker', $diagnostic['matched']);
        $this->assertContains('git', $diagnostic['matched']);
        $this->assertContains('anglais', $diagnostic['missing']);
        $this->assertNotContains('anglais', $diagnostic['matched']);

        $letter = $response->json('letter');
        $this->assertStringContainsString('Développeur Laravel PHP', $letter);
        $this->assertStringContainsString('TogoTech', $letter);
        $this->assertStringContainsString('Afi Kossi', $letter);
        $this->assertStringContainsString('laravel', $letter);

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'preparation_viewed',
            'subject_type' => 'job',
            'subject_id' => $job->id,
        ]);
    }

    public function test_preparation_endpoint_works_for_guest_without_cv(): void
    {
        $job = $this->makeJob();

        $response = $this->getJson("/api/jobs/{$job->id}/preparation")
            ->assertOk()
            ->assertJsonPath('has_cv', false)
            ->assertJsonPath('diagnostic.matched_count', 0)
            ->assertJsonPath('job.title', $job->title);

        $this->assertSame(
            $response->json('diagnostic.keywords_count'),
            $response->json('diagnostic.missing_count')
        );
        $this->assertNotEmpty($response->json('checklist'));
        $this->assertStringContainsString('[Votre nom]', $response->json('letter'));
        $this->assertStringContainsString($job->title, $response->json('letter'));

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'preparation_viewed',
            'subject_type' => 'job',
            'subject_id' => $job->id,
        ]);
    }

    public function test_profile_matches_uses_shared_keyword_service(): void
    {
        $user = $this->makeUser(['cv_keywords' => ['laravel', 'php']]);
        $job = $this->makeJob();

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/profile/matches')
            ->assertOk();

        $this->assertGreaterThan(0, $response->json("scores.{$job->id}"));

        $empty = $this->makeUser();
        $this->actingAs($empty, 'sanctum')
            ->getJson('/api/profile/matches')
            ->assertOk()
            ->assertJsonPath('scores', []);
    }
}
