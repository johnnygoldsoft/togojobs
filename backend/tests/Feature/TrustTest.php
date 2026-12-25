<?php

namespace Tests\Feature;

use App\Models\JobListing;
use App\Models\JobReport;
use App\Models\Source;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class TrustTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::create([
            'name' => 'Admin',
            'email' => 'admin-'.uniqid().'@kekeli.test',
            'password' => Hash::make('admin1234'),
            'role' => 'admin',
        ]);
    }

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
            'external_hash' => hash('sha256', 'trust-job-'.$counter),
            'title' => 'Développeur Laravel',
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'CDI',
            'summary' => 'Développement d’applications web.',
            'source_url' => 'https://example.com/job/'.$counter,
            'published_at' => now(),
            'status' => 'active',
        ], $overrides));
    }

    public function test_public_job_exposes_verification_status_and_reports_count(): void
    {
        $job = $this->makeJob();

        $this->getJson("/api/jobs/{$job->id}")
            ->assertOk()
            ->assertJsonPath('verification_status', 'unverified')
            ->assertJsonPath('reports_count', 0);
    }

    public function test_guest_can_report_a_job_and_duplicate_reports_are_blocked_for_users(): void
    {
        $job = $this->makeJob();

        $this->postJson("/api/jobs/{$job->id}/report", [
            'reason' => 'frais_dossier',
            'details' => 'On me demande 5 000 FCFA pour un dossier.',
        ])->assertStatus(201)
            ->assertJsonPath('already_reported', false);

        $this->assertDatabaseHas('job_reports', [
            'job_listing_id' => $job->id,
            'reason' => 'frais_dossier',
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'report_submitted',
            'subject_type' => 'job',
            'subject_id' => $job->id,
        ]);

        $this->postJson("/api/jobs/{$job->id}/report", ['reason' => 'inconnue'])
            ->assertStatus(422);

        $user = User::create([
            'name' => 'Candidat',
            'email' => 'candidat-'.uniqid().'@kekeli.test',
            'password' => Hash::make('password123'),
            'role' => 'user',
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/jobs/{$job->id}/report", ['reason' => 'arnaque'])
            ->assertStatus(201);

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/jobs/{$job->id}/report", ['reason' => 'arnaque'])
            ->assertOk()
            ->assertJsonPath('already_reported', true);

        $this->assertSame(1, JobReport::where('job_listing_id', $job->id)->where('user_id', $user->id)->count());
        $this->assertSame(2, JobReport::where('job_listing_id', $job->id)->count());
    }

    public function test_admin_can_review_reports_and_verify_jobs(): void
    {
        $admin = $this->admin();
        $job = $this->makeJob();

        $report = JobReport::create([
            'job_listing_id' => $job->id,
            'reason' => 'arnaque',
            'details' => 'Le recruteur demande une avance.',
            'status' => 'pending',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/reports?status=pending')
            ->assertOk()
            ->assertJsonPath('counts.pending', 1)
            ->assertJsonPath('reports.data.0.id', $report->id)
            ->assertJsonPath('reports.data.0.job.verification_status', 'unverified');

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/reports/{$report->id}", [
                'status' => 'confirmed',
                'admin_note' => 'Vérifié : demande de frais.',
            ])
            ->assertOk()
            ->assertJsonPath('report.status', 'confirmed')
            ->assertJsonPath('report.job.verification_status', 'suspect');

        $this->assertNotNull($report->fresh()->reviewed_at);

        $this->getJson("/api/jobs/{$job->id}")
            ->assertOk()
            ->assertJsonPath('verification_status', 'suspect')
            ->assertJsonPath('reports_count', 1);

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/jobs/{$job->id}/verification", ['verification_status' => 'verified'])
            ->assertOk()
            ->assertJsonPath('job.verification_status', 'verified');

        $this->assertNotNull($job->fresh()->verified_at);
        $this->assertSame($admin->id, $job->fresh()->verified_by);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/jobs?verification=verified')
            ->assertOk()
            ->assertJsonPath('jobs.total', 1)
            ->assertJsonPath('jobs.data.0.verification_status', 'verified');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonPath('pending_reports_count', 0)
            ->assertJsonPath('verified_jobs_count', 1);

        $user = User::create([
            'name' => 'Simple',
            'email' => 'simple-'.uniqid().'@kekeli.test',
            'password' => Hash::make('password123'),
            'role' => 'user',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/admin/reports')
            ->assertStatus(403);

        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/admin/jobs/{$job->id}/verification", ['verification_status' => 'verified'])
            ->assertStatus(403);
    }

    public function test_dismissing_a_report_leaves_job_verification_untouched(): void
    {
        $admin = $this->admin();
        $job = $this->makeJob();
        $report = JobReport::create([
            'job_listing_id' => $job->id,
            'reason' => 'spam',
            'status' => 'pending',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/reports/{$report->id}", ['status' => 'dismissed'])
            ->assertOk()
            ->assertJsonPath('report.status', 'dismissed')
            ->assertJsonPath('report.job.verification_status', 'unverified');
    }
}
