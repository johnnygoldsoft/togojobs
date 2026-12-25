<?php

namespace Tests\Feature;

use App\Models\AnalyticsEvent;
use App\Models\JobApplication;
use App\Models\JobListing;
use App\Models\Source;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ApplicationTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role = 'user'): User
    {
        return User::create([
            'name' => 'Candidat '.uniqid(),
            'email' => 'user-'.uniqid().'@kekeli.test',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    private function makeJob(): JobListing
    {
        $source = Source::firstOrCreate(
            ['name' => 'Source Test'],
            ['base_url' => 'https://example.com', 'scraper_type' => 'mock', 'is_active' => true]
        );
        static $counter = 0;
        $counter++;

        return JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'app-job-'.$counter),
            'title' => 'Développeur Laravel',
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'CDI',
            'summary' => 'Développement web.',
            'source_url' => 'https://example.com/job/'.$counter,
            'published_at' => now(),
            'status' => 'active',
        ]);
    }

    public function test_guest_cannot_access_applications(): void
    {
        $this->getJson('/api/applications')->assertUnauthorized();
        $this->postJson('/api/applications', ['title' => 'Test'])->assertUnauthorized();
    }

    public function test_user_can_track_a_job_application_and_duplicates_are_blocked(): void
    {
        $user = $this->makeUser();
        $job = $this->makeJob();

        $res = $this->actingAs($user, 'sanctum')
            ->postJson('/api/applications', ['job_listing_id' => $job->id])
            ->assertStatus(201)
            ->assertJsonPath('already_exists', false)
            ->assertJsonPath('application.title', $job->title)
            ->assertJsonPath('application.company', 'TogoTech')
            ->assertJsonPath('application.source_name', 'Source Test')
            ->assertJsonPath('application.status', 'applied')
            ->assertJsonPath('summary.total', 1)
            ->assertJsonPath('summary.by_status.applied', 1);

        $application = JobApplication::findOrFail($res->json('application.id'));
        $this->assertNotNull($application->applied_at);
        $this->assertNotNull($application->next_follow_up_at);
        $this->assertSame($user->id, $application->user_id);

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'application_created',
            'subject_type' => 'application',
            'subject_id' => $application->id,
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/applications', ['job_listing_id' => $job->id])
            ->assertOk()
            ->assertJsonPath('already_exists', true)
            ->assertJsonPath('application.id', $application->id);

        $this->assertSame(1, JobApplication::where('user_id', $user->id)->count());
    }

    public function test_user_can_add_manual_external_application_and_list_it(): void
    {
        $user = $this->makeUser();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/applications', [
                'title' => 'Chargé de communication',
                'company' => 'ONG Espoir',
                'location' => 'Kara',
                'source_name' => 'Site de l’ONG',
                'source_url' => 'https://ong.example.org/offre',
                'status' => 'to_apply',
                'notes' => 'Envoyer CV + lettre avant vendredi.',
            ])
            ->assertStatus(201)
            ->assertJsonPath('application.status', 'to_apply')
            ->assertJsonPath('summary.total', 1)
            ->assertJsonPath('summary.by_status.to_apply', 1);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/applications')
            ->assertOk()
            ->assertJsonPath('applications.0.title', 'Chargé de communication')
            ->assertJsonPath('summary.total', 1);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/applications', [])
            ->assertStatus(422);
    }

    public function test_user_can_update_and_delete_own_application_but_not_another_users(): void
    {
        $owner = $this->makeUser();
        $other = $this->makeUser();
        $job = $this->makeJob();

        $application = JobApplication::create([
            'user_id' => $owner->id,
            'job_listing_id' => $job->id,
            'title' => $job->title,
            'company' => $job->company,
            'status' => 'applied',
            'applied_at' => now()->subDays(3),
            'next_follow_up_at' => now()->subDay(),
        ]);

        $this->actingAs($other, 'sanctum')
            ->patchJson("/api/applications/{$application->id}", ['status' => 'interview'])
            ->assertForbidden();
        $this->actingAs($other, 'sanctum')
            ->deleteJson("/api/applications/{$application->id}")
            ->assertForbidden();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/applications')
            ->assertOk()
            ->assertJsonPath('summary.due_count', 1);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/applications/{$application->id}", [
                'status' => 'interview',
                'next_follow_up_at' => now()->addDays(2)->toDateString(),
                'notes' => 'Entretien technique prévu.',
            ])
            ->assertOk()
            ->assertJsonPath('application.status', 'interview')
            ->assertJsonPath('summary.by_status.interview', 1)
            ->assertJsonPath('summary.by_status.applied', 0)
            ->assertJsonPath('summary.due_count', 0)
            ->assertJsonPath('summary.upcoming_count', 1);

        $this->assertSame(1, AnalyticsEvent::where('event_type', 'application_status_changed')->count());
        $changed = AnalyticsEvent::where('event_type', 'application_status_changed')->firstOrFail();
        $this->assertSame('applied', $changed->metadata['from']);
        $this->assertSame('interview', $changed->metadata['to']);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/applications/{$application->id}")
            ->assertOk()
            ->assertJsonPath('summary.total', 0);
        $this->assertDatabaseMissing('job_applications', ['id' => $application->id]);
    }

    public function test_admin_analytics_exposes_application_funnel(): void
    {
        $admin = $this->makeUser('admin');
        $user = $this->makeUser();
        $job = $this->makeJob();

        foreach (['job_view', 'job_click', 'application_created', 'application_status_changed'] as $type) {
            AnalyticsEvent::create([
                'event_type' => $type,
                'path' => '/offres/'.$job->id,
                'subject_type' => str_starts_with($type, 'application') ? 'application' : 'job',
                'subject_id' => $job->id,
                'visitor_id' => 'v1',
                'metadata' => ['to' => 'interview'],
                'created_at' => now(),
            ]);
        }

        JobApplication::create([
            'user_id' => $user->id,
            'job_listing_id' => $job->id,
            'title' => $job->title,
            'status' => 'interview',
            'applied_at' => now(),
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics?days=30')
            ->assertOk()
            ->assertJsonPath('funnel.job_views', 1)
            ->assertJsonPath('funnel.job_clicks', 1)
            ->assertJsonPath('funnel.applications', 1)
            ->assertJsonPath('funnel.interviews_or_offers', 1)
            ->assertJsonPath('funnel.interview_events', 1)
            ->assertJsonPath('application_statuses.period.interview', 1)
            ->assertJsonPath('application_statuses.all_time.interview', 1)
            ->assertJsonPath('totals.application_created', 1)
            ->assertJsonPath('daily.29.applications', 1);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/analytics/track', ['event_type' => 'application_created'])
            ->assertStatus(201);
    }
}
