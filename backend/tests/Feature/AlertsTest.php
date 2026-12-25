<?php

namespace Tests\Feature;

use App\Mail\SavedSearchDigest;
use App\Mail\TestMail;
use App\Models\AnalyticsEvent;
use App\Models\JobListing;
use App\Models\SavedSearch;
use App\Models\SiteSetting;
use App\Models\Source;
use App\Models\User;
use App\Services\TelegramNotifier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class AlertsTest extends TestCase
{
    use RefreshDatabase;

    private function makeUser(string $role = 'user'): User
    {
        return User::create([
            'name' => 'Utilisateur '.uniqid(),
            'email' => 'user-'.uniqid().'@kekeli.test',
            'password' => Hash::make('password123'),
            'role' => $role,
        ]);
    }

    private function makeJob(array $overrides = [], ?int $createdDaysAgo = null): JobListing
    {
        $source = Source::firstOrCreate(
            ['name' => 'Source Test'],
            ['base_url' => 'https://example.com', 'scraper_type' => 'mock', 'is_active' => true]
        );
        static $counter = 0;
        $counter++;

        $createdAt = $createdDaysAgo !== null ? now()->subDays($createdDaysAgo) : now();

        $job = new JobListing(array_merge([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'alert-job-'.$counter),
            'title' => 'Développeur Laravel',
            'company' => 'TogoTech',
            'location' => 'Lomé',
            'job_type' => 'CDI',
            'summary' => 'Développement web.',
            'source_url' => 'https://example.com/job/'.$counter,
            'published_at' => $createdAt,
            'status' => 'active',
        ], $overrides));
        $job->created_at = $createdAt;
        $job->updated_at = $createdAt;
        $job->save();

        return $job;
    }

    public function test_saved_search_lifecycle_and_deduplication(): void
    {
        $this->getJson('/api/saved-searches')->assertUnauthorized();
        $this->postJson('/api/saved-searches', ['q' => 'test'])->assertUnauthorized();

        $user = $this->makeUser();
        $other = $this->makeUser();
        $this->makeJob(['title' => 'Développeur Laravel CDI']);
        $this->makeJob(['title' => 'Comptable', 'job_type' => 'CDD']);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/saved-searches', ['frequency' => 'daily'])
            ->assertStatus(422);

        $created = $this->actingAs($user, 'sanctum')
            ->postJson('/api/saved-searches', [
                'q' => 'Laravel',
                'job_type' => 'CDI',
                'location' => 'Lomé',
                'frequency' => 'weekly',
            ])
            ->assertStatus(201)
            ->assertJsonPath('already_exists', false)
            ->assertJsonPath('saved_search.label', '« Laravel » · CDI · Lomé')
            ->assertJsonPath('saved_search.frequency', 'weekly')
            ->assertJsonPath('saved_search.is_active', true)
            ->assertJsonPath('saved_search.matches_count', 1)
            ->assertJsonMissingPath('saved_search.unsubscribe_token');

        $id = $created->json('saved_search.id');
        $this->assertNotEmpty(SavedSearch::findOrFail($id)->unsubscribe_token);
        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'saved_search_created',
            'subject_type' => 'saved_search',
            'subject_id' => $id,
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/saved-searches', [
                'q' => 'Laravel',
                'job_type' => 'CDI',
                'location' => 'Lomé',
                'frequency' => 'daily',
                'label' => 'Mon alerte Laravel',
            ])
            ->assertOk()
            ->assertJsonPath('already_exists', true)
            ->assertJsonPath('saved_search.id', $id)
            ->assertJsonPath('saved_search.label', 'Mon alerte Laravel')
            ->assertJsonPath('saved_search.frequency', 'daily');

        $this->assertSame(1, SavedSearch::where('user_id', $user->id)->count());

        $token = SavedSearch::findOrFail($id)->unsubscribe_token;
        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/saved-searches/{$id}", ['is_active' => false])
            ->assertOk()
            ->assertJsonPath('saved_search.is_active', false);

        $this->postJson("/api/saved-searches/unsubscribe/{$token}")
            ->assertOk()
            ->assertJsonPath('label', 'Mon alerte Laravel');
        $this->assertFalse(SavedSearch::findOrFail($id)->is_active);

        $this->postJson('/api/saved-searches/unsubscribe/invalid-token')->assertNotFound();

        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/saved-searches/{$id}", ['frequency' => 'weekly'])
            ->assertOk()
            ->assertJsonPath('saved_search.frequency', 'weekly');

        $this->actingAs($other, 'sanctum')
            ->patchJson("/api/saved-searches/{$id}", ['frequency' => 'daily'])
            ->assertForbidden();
        $this->actingAs($other, 'sanctum')
            ->deleteJson("/api/saved-searches/{$id}")
            ->assertForbidden();
        $this->actingAs($other, 'sanctum')
            ->getJson('/api/saved-searches')
            ->assertOk()
            ->assertJsonCount(0, 'searches');

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/saved-searches')
            ->assertOk()
            ->assertJsonPath('searches.0.id', $id)
            ->assertJsonPath('searches.0.criteria_summary', '« Laravel » · CDI · Lomé')
            ->assertJsonPath('searches.0.matches_count', 1);

        $this->actingAs($user, 'sanctum')
            ->deleteJson("/api/saved-searches/{$id}")
            ->assertOk();
        $this->assertDatabaseMissing('saved_searches', ['id' => $id]);
    }

    public function test_alerts_command_sends_due_digests_and_marks_them_sent(): void
    {
        Mail::fake();
        $user = $this->makeUser();

        $matching = $this->makeJob(['title' => 'Développeur Laravel Senior']);
        $this->makeJob(['title' => 'Comptable', 'company' => 'Autre']);
        $this->makeJob(['title' => 'Développeur Laravel ancien'], 3);

        $weeklyLastAlerted = now()->subDays(2)->startOfSecond();

        $daily = SavedSearch::create([
            'user_id' => $user->id,
            'label' => 'Laravel Lomé',
            'q' => 'Laravel',
            'job_type' => 'CDI',
            'location' => 'Lomé',
            'frequency' => 'daily',
        ]);

        $weekly = SavedSearch::create([
            'user_id' => $user->id,
            'label' => 'Laravel hebdo',
            'q' => 'Laravel',
            'frequency' => 'weekly',
            'last_alerted_at' => $weeklyLastAlerted,
        ]);

        $inactive = SavedSearch::create([
            'user_id' => $user->id,
            'label' => 'Laravel inactif',
            'q' => 'Laravel',
            'frequency' => 'daily',
            'is_active' => false,
        ]);

        $this->artisan('alerts:send')->assertExitCode(0);

        Mail::assertQueued(SavedSearchDigest::class, function (SavedSearchDigest $mail) use ($daily, $matching, $user) {
            return $mail->search->id === $daily->id
                && $mail->hasTo($user->email)
                && $mail->jobs->count() === 1
                && $mail->jobs->first()->id === $matching->id
                && str_contains($mail->unsubscribeUrl, $daily->unsubscribe_token)
                && str_contains($mail->unsubscribeUrl, '/desinscription-alertes/');
        });
        Mail::assertQueuedCount(1);

        $daily->refresh();
        $this->assertNotNull($daily->last_alerted_at);
        $this->assertTrue($weekly->fresh()->last_alerted_at->equalTo($weeklyLastAlerted));

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'alert_email_sent',
            'subject_type' => 'saved_search',
            'subject_id' => $daily->id,
        ]);

        $this->assertSame('weekly', $weekly->fresh()->frequency);
        $this->assertTrue($weekly->fresh()->last_alerted_at->equalTo($weeklyLastAlerted));
        $this->assertNull($inactive->fresh()->last_alerted_at);

        $this->artisan('alerts:send')->assertExitCode(0);
        Mail::assertQueuedCount(1);

        $daily->forceFill(['last_alerted_at' => now()->subDays(2)])->save();
        $this->artisan('alerts:send')->assertExitCode(0);
        Mail::assertQueuedCount(2);
    }

    public function test_admin_can_configure_mail_encrypt_password_and_send_test_email(): void
    {
        Mail::fake();
        $admin = $this->makeUser('admin');
        $regular = $this->makeUser();

        $this->actingAs($regular, 'sanctum')->getJson('/api/admin/mail-settings')->assertForbidden();
        $this->actingAs($regular, 'sanctum')
            ->putJson('/api/admin/mail-settings', ['provider' => 'log'])
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/mail-settings')
            ->assertOk()
            ->assertJsonPath('settings.provider', 'log')
            ->assertJsonPath('settings.password', '')
            ->assertJsonPath('settings.password_set', false);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/mail-settings', ['provider' => 'custom'])
            ->assertStatus(422);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/mail-settings', [
                'provider' => 'gmail',
                'host' => 'smtp.gmail.com',
                'port' => 587,
                'encryption' => 'tls',
                'username' => 'kekeli@gmail.com',
                'password' => 'mot-de-passe-application',
                'from_address' => 'contact@kekeliemploi.tg',
                'from_name' => 'Kekeli Emploi',
            ])
            ->assertOk()
            ->assertJsonPath('settings.provider', 'gmail')
            ->assertJsonPath('settings.host', 'smtp.gmail.com')
            ->assertJsonPath('settings.password', '')
            ->assertJsonPath('settings.password_set', true)
            ->assertJsonPath('message', 'Configuration e-mail enregistrée.');

        $stored = SiteSetting::where('key', 'mail_password')->value('value');
        $this->assertNotSame('mot-de-passe-application', $stored);
        $this->assertSame('mot-de-passe-application', Crypt::decryptString($stored));

        $this->assertSame('smtp', config('mail.default'));
        $this->assertSame('smtp.gmail.com', config('mail.mailers.smtp.host'));
        $this->assertSame(587, config('mail.mailers.smtp.port'));
        $this->assertSame('kekeli@gmail.com', config('mail.mailers.smtp.username'));
        $this->assertSame('mot-de-passe-application', config('mail.mailers.smtp.password'));
        $this->assertSame('contact@kekeliemploi.tg', config('mail.from.address'));

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/mail-settings', [
                'provider' => 'gmail',
                'host' => 'smtp.gmail.com',
                'port' => 587,
                'encryption' => 'tls',
                'username' => 'kekeli@gmail.com',
                'password' => '',
                'from_address' => 'contact@kekeliemploi.tg',
                'from_name' => 'Kekeli Emploi',
            ])
            ->assertOk()
            ->assertJsonPath('settings.password_set', true);
        $this->assertSame(
            'mot-de-passe-application',
            Crypt::decryptString(SiteSetting::where('key', 'mail_password')->value('value'))
        );

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/mail-settings/test', ['to' => 'test@kekeliemploi.tg'])
            ->assertOk()
            ->assertJsonPath('message', 'E-mail de test envoyé à test@kekeliemploi.tg.');

        Mail::assertSent(TestMail::class, fn (TestMail $mail) => $mail->hasTo('test@kekeliemploi.tg'));

        Mail::fake();
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/mail-settings/test', [])
            ->assertOk();
        Mail::assertSent(TestMail::class, fn (TestMail $mail) => $mail->hasTo($admin->email));

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/mail-settings/test', ['to' => 'pas-un-email'])
            ->assertStatus(422);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/mail-settings', [
                'provider' => 'gmail',
                'from_address' => 'contact@kekeliemploi.tg',
                'clear_password' => true,
            ])
            ->assertOk()
            ->assertJsonPath('settings.password_set', false);

        $this->actingAs($admin, 'sanctum')
            ->putJson('/api/admin/mail-settings', ['provider' => 'log'])
            ->assertOk();
        $this->assertSame('log', config('mail.default'));

        SiteSetting::updateOrCreate(['key' => 'mail_password'], ['value' => 'secret-value']);
        SiteSetting::updateOrCreate(['key' => 'mail_host'], ['value' => 'smtp.secret.test']);

        $this->getJson('/api/settings/public')
            ->assertOk()
            ->assertJsonMissingPath('settings.mail_password')
            ->assertJsonMissingPath('settings.mail_host');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/settings')
            ->assertOk()
            ->assertJsonMissingPath('settings.mail_password')
            ->assertJsonMissingPath('settings.mail_host');
    }

    public function test_telegram_notifier_uses_config_and_frontend_url(): void
    {
        Http::fake();
        config([
            'services.telegram.bot_token' => '123:token',
            'services.telegram.chat_id' => '-100999',
            'app.frontend_url' => 'https://kekeli-emploi.test',
        ]);

        $job = $this->makeJob(['title' => 'Designer UI']);

        app(TelegramNotifier::class)->notifyNewJob($job);

        Http::assertSent(function ($request) use ($job) {
            return $request->url() === 'https://api.telegram.org/bot123:token/sendMessage'
                && $request['chat_id'] === '-100999'
                && str_contains($request['text'], 'Designer UI')
                && str_contains($request['text'], 'https://kekeli-emploi.test/offres/'.$job->id);
        });

        Http::fake();
        config(['services.telegram.bot_token' => null, 'services.telegram.chat_id' => null]);
        app(TelegramNotifier::class)->notifyNewJob($job);
        Http::assertNothingSent();
    }
}
