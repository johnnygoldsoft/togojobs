<?php

namespace Tests\Feature;

use App\Models\JobListing;
use App\Models\Source;
use App\Models\User;
use App\Services\KeywordExtractor;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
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

    private function makePdf(string $text): string
    {
        $stream = 'BT /F1 12 Tf 72 720 Td ('.$text.') Tj ET';
        $objects = [
            1 => '<< /Type /Catalog /Pages 2 0 R >>',
            2 => '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
            3 => '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
            4 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
            5 => '<< /Length '.strlen($stream)." >>\nstream\n".$stream."\nendstream",
        ];

        $pdf = "%PDF-1.4\n";
        $offsets = [];
        foreach ($objects as $num => $body) {
            $offsets[$num] = strlen($pdf);
            $pdf .= "$num 0 obj\n$body\nendobj\n";
        }
        $xrefPos = strlen($pdf);
        $pdf .= 'xref'."\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n";
        for ($i = 1; $i <= count($objects); $i++) {
            $pdf .= sprintf("%010d 00000 n \n", $offsets[$i]);
        }

        return $pdf.'trailer'."\n<< /Size ".(count($objects) + 1)." /Root 1 0 R >>\nstartxref\n{$xrefPos}\n%%EOF\n";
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

    public function test_cv_upload_extracts_ranked_keywords_and_rejects_unreadable_pdf(): void
    {
        Storage::fake('local');
        $user = $this->makeUser();

        $response = $this->actingAs($user, 'sanctum')->post('/api/profile/cv', [
            'cv' => UploadedFile::fake()->createWithContent(
                'cv.pdf',
                $this->makePdf('Developpeur Laravel PHP MySQL Laravel')
            ),
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('has_cv', true)
            ->assertJsonPath('keywords_count', 4);

        $user->refresh();
        $this->assertNotEmpty($user->cv_path);
        $this->assertSame('laravel', $user->cv_keywords[0]);
        $this->assertContains('mysql', $user->cv_keywords);
        $this->assertContains('developpeur', $user->cv_keywords);
        Storage::disk('local')->assertExists($user->cv_path);
        $savedPath = $user->cv_path;

        $bad = $this->actingAs($user, 'sanctum')->post('/api/profile/cv', [
            'cv' => UploadedFile::fake()->createWithContent('scan.pdf', "%PDF-1.4\nnot really a pdf\n%%EOF\n"),
        ], ['Accept' => 'application/json']);

        $bad->assertStatus(422)->assertJsonValidationErrors('cv');
        $user->refresh();
        $this->assertSame($savedPath, $user->cv_path);
        $this->assertContains('laravel', $user->cv_keywords);
        $this->assertCount(1, Storage::disk('local')->files("cvs/{$user->id}"));
    }

    public function test_cv_match_endpoint_extracts_keywords_and_scores_active_jobs(): void
    {
        $job = $this->makeJob([
            'title' => 'Developpeur Laravel',
            'summary' => 'Laravel, MySQL et Docker.',
        ]);
        $expired = $this->makeJob([
            'title' => 'Developpeur Laravel',
            'status' => 'expired',
        ]);

        $response = $this->post('/api/cv/match', [
            'cv' => UploadedFile::fake()->createWithContent(
                'cv.pdf',
                $this->makePdf('Developpeur Laravel PHP MySQL')
            ),
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('keywords_count', 4);

        $this->assertContains('laravel', $response->json('top_keywords'));
        $this->assertGreaterThan(50, $response->json("scores.{$job->id}"));
        $this->assertArrayNotHasKey((string) $expired->id, $response->json('scores'));
        $this->assertSame($response->json("scores.{$job->id}"), $response->json("details.{$job->id}.score"));

        $bad = $this->post('/api/cv/match', [
            'cv' => UploadedFile::fake()->createWithContent('scan.pdf', "%PDF-1.4\nnot really a pdf\n%%EOF\n"),
        ], ['Accept' => 'application/json']);
        $bad->assertStatus(422)->assertJsonValidationErrors('cv');
    }

    public function test_match_aliases_and_short_tokens_are_recognized(): void
    {
        $extractor = app(KeywordExtractor::class);

        $keywords = $extractor->keywords('Maîtrise de Go, C# et JS');
        $this->assertContains('go', $keywords);
        $this->assertContains('c#', $keywords);
        $this->assertContains('js', $keywords);

        $job = $this->makeJob([
            'title' => 'Poste JavaScript React',
            'summary' => 'Node.js et PostgreSQL.',
        ]);

        $this->assertGreaterThan(0, $extractor->matchScore(['js', 'reactjs', 'nodejs', 'postgres'], $job));
        $this->assertSame(99, $extractor->matchScore(['javascript', 'react', 'node', 'postgresql'], $job));

        // Variantes développeur / développement reconnues comme équivalentes.
        $devJob = $this->makeJob(['title' => 'Développeur', 'summary' => '']);
        $this->assertSame(99, $extractor->matchScore(['developpement'], $devJob));
    }

    public function test_cv_profile_detects_experience_education_and_languages(): void
    {
        $extractor = app(KeywordExtractor::class);

        $profile = $extractor->profileFromText(
            'Developpeur web avec 5 ans d experience. Licence informatique. Langues : francais, anglais.'
        );
        $this->assertSame(5, $profile['years_experience']);
        $this->assertSame('Licence', $profile['education']);
        $this->assertEqualsCanonicalizing(['Français', 'Anglais'], $profile['languages']);

        $periodProfile = $extractor->profileFromText('Developpeur 2019 - 2022 et 2023 - present. Master.');
        $this->assertSame((int) date('Y') - 2019, $periodProfile['years_experience']);
        $this->assertSame('Master', $periodProfile['education']);
    }

    public function test_cv_upload_returns_profile_and_matches_include_details(): void
    {
        Storage::fake('local');
        $user = $this->makeUser();
        $job = $this->makeJob([
            'title' => 'Developpeur Laravel',
            'summary' => 'Laravel, MySQL, Docker et Git.',
        ]);

        $upload = $this->actingAs($user, 'sanctum')->post('/api/profile/cv', [
            'cv' => UploadedFile::fake()->createWithContent(
                'cv.pdf',
                $this->makePdf('Developpeur Laravel PHP MySQL Docker avec 5 ans d experience Licence francais anglais')
            ),
        ], ['Accept' => 'application/json']);

        $upload->assertOk()
            ->assertJsonPath('profile.years_experience', 5)
            ->assertJsonPath('profile.education', 'Licence')
            ->assertJsonPath('profile.languages', ['Français', 'Anglais']);

        $user->refresh();
        $this->assertSame('Licence', $user->cv_profile['education']);

        $matches = $this->actingAs($user, 'sanctum')
            ->getJson('/api/profile/matches')
            ->assertOk();

        $this->assertSame($matches->json("scores.{$job->id}"), $matches->json("details.{$job->id}.score"));
        $this->assertContains('laravel', $matches->json("details.{$job->id}.matched"));
        $this->assertGreaterThan(0, $matches->json("details.{$job->id}.matched_count"));
        $this->assertGreaterThan(0, $matches->json("details.{$job->id}.keywords_count"));

        $this->actingAs($user, 'sanctum')
            ->deleteJson('/api/profile/cv')
            ->assertOk()
            ->assertJsonPath('has_cv', false);
        $user->refresh();
        $this->assertNull($user->cv_profile);
    }

    public function test_relevance_sort_orders_best_matches_first_across_pages(): void
    {
        $user = $this->makeUser(['cv_keywords' => ['laravel', 'php', 'mysql', 'docker']]);

        $weak = $this->makeJob([
            'title' => 'Agent commercial',
            'summary' => 'Vente et relation client.',
            'published_at' => now(),
        ]);
        $strong = $this->makeJob([
            'title' => 'Développeur Laravel PHP',
            'summary' => 'MySQL et Docker.',
            'published_at' => now()->subDays(3),
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/jobs?sort=relevance')
            ->assertOk();

        $ids = collect($response->json('jobs.data'))->pluck('id')->all();
        $this->assertSame([$strong->id, $weak->id], $ids);

        // Sans CV, le tri de pertinence retombe sur les offres récentes.
        $this->app['auth']->forgetGuards();
        $guest = $this->getJson('/api/jobs?sort=relevance')->assertOk();
        $this->assertSame($weak->id, $guest->json('jobs.data.0.id'));
    }

    public function test_job_category_label_does_not_inflate_match_scores(): void
    {
        $extractor = app(KeywordExtractor::class);
        $job = $this->makeJob([
            'title' => 'AGENTS DE SECURITE',
            'category' => 'Informatique & Tech',
            'summary' => '',
        ]);

        $this->assertSame(0, $extractor->matchScore(['informatique', 'technicien'], $job));
        $this->assertSame(50, $extractor->matchScore(['securite'], $job));
        $this->assertSame(99, $extractor->matchScore(['agents', 'securite'], $job));
        $this->assertNotContains('informatique', $extractor->jobKeywords($job));

        $diagnostic = $extractor->diagnose(['agents'], $job);
        $this->assertSame(50, $diagnostic['score']);
        $this->assertSame(['agents'], $diagnostic['matched']);
        $this->assertSame(['securite'], $diagnostic['missing']);
    }
}
