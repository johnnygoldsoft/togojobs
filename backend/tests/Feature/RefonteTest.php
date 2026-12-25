<?php

namespace Tests\Feature;

use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\JobListing;
use App\Models\Source;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class RefonteTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::create([
            'name' => 'Admin',
            'email' => 'admin-'.uniqid().'@togojobs.tg',
            'password' => Hash::make('admin1234'),
            'role' => 'admin',
        ]);
    }

    private function makeArticle(array $overrides = []): Article
    {
        $category = ArticleCategory::create([
            'name' => 'Conseils CV',
            'slug' => 'conseils-cv',
        ]);

        return Article::create(array_merge([
            'title' => 'Article test',
            'slug' => 'article-test',
            'category_id' => $category->id,
            'category' => 'Conseils CV',
            'excerpt' => 'Extrait',
            'content' => 'Contenu de test',
            'status' => 'published',
            'is_published' => true,
            'published_at' => now()->subDay(),
        ], $overrides));
    }

    public function test_articles_can_be_filtered_and_shared(): void
    {
        $this->makeArticle();

        $list = $this->getJson('/api/articles?category=conseils-cv');
        $list->assertOk()->assertJsonPath('articles.data.0.slug', 'article-test');
        $list->assertJsonPath('articles.data.0.category_name', 'Conseils CV');

        $show = $this->getJson('/api/articles/article-test');
        $show->assertOk()->assertJsonPath('article.views_count', 1);

        $this->postJson('/api/articles/article-test/share')
            ->assertOk()
            ->assertJsonPath('shares_count', 1);

        $this->assertDatabaseHas('analytics_events', [
            'event_type' => 'article_share',
            'subject_type' => 'article',
        ]);
    }

    public function test_admin_can_manage_article_categories(): void
    {
        $admin = $this->admin();

        $created = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/article-categories', [
            'name' => 'Mobilité',
            'description' => 'Conseils pour travailler à l’étranger',
        ]);
        $created->assertStatus(201);
        $id = $created->json('category.id');

        $this->getJson('/api/article-categories')
            ->assertOk()
            ->assertJsonFragment(['name' => 'Mobilité']);

        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/article-categories/{$id}", [
            'name' => 'Mobilité internationale',
            'description' => 'Mise à jour',
        ])->assertOk()->assertJsonPath('category.name', 'Mobilité internationale');

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/article-categories/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('article_categories', ['id' => $id]);
    }

    public function test_admin_can_create_update_and_delete_an_article(): void
    {
        $admin = $this->admin();
        $category = ArticleCategory::create(['name' => 'Entretien', 'slug' => 'entretien']);

        $created = $this->actingAs($admin, 'sanctum')->postJson('/api/admin/articles', [
            'title' => 'Préparer son entretien',
            'category_id' => $category->id,
            'content' => '## Titre\n\nUn contenu de test.',
            'status' => 'draft',
            'meta_title' => 'Meta entretien',
        ]);
        $created->assertStatus(201)
            ->assertJsonPath('article.status', 'draft')
            ->assertJsonPath('article.category_name', 'Entretien');
        $id = $created->json('article.id');

        $this->actingAs($admin, 'sanctum')->putJson("/api/admin/articles/{$id}", [
            'title' => 'Préparer son entretien (mis à jour)',
            'category_id' => $category->id,
            'content' => 'Contenu publié',
            'status' => 'published',
        ])->assertOk()->assertJsonPath('article.status', 'published');

        $this->getJson('/api/articles')->assertOk()->assertJsonPath('articles.total', 1);

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/articles/{$id}")
            ->assertOk();

        $this->assertDatabaseMissing('articles', ['id' => $id]);
    }

    public function test_analytics_tracking_and_admin_overview(): void
    {
        $this->postJson('/api/analytics/track', [
            'event_type' => 'page_view',
            'path' => '/',
            'visitor_id' => 'visitor-1',
        ])->assertStatus(201);

        $this->postJson('/api/analytics/track', [
            'event_type' => 'job_click',
            'path' => '/offres/1',
            'subject_type' => 'job',
            'subject_id' => 1,
            'visitor_id' => 'visitor-1',
        ])->assertStatus(201);

        $admin = $this->admin();
        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/analytics?days=7')
            ->assertOk()
            ->assertJsonPath('totals.page_views', 1)
            ->assertJsonPath('totals.job_clicks', 1)
            ->assertJsonPath('totals.unique_visitors', 1)
            ->assertJsonCount(7, 'daily');
    }

    public function test_admin_can_update_seo_settings_and_public_settings_are_exposed(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin, 'sanctum')->putJson('/api/admin/settings', [
            'site_name' => 'TogoJobs',
            'meta_title' => 'TogoJobs — Emplois au Togo',
            'meta_description' => 'Trouvez votre prochain emploi ou stage au Togo.',
            'google_analytics_id' => 'G-TEST123456',
            'meta_pixel_id' => '123456789',
            'robots_txt' => "User-agent: *\nAllow: /\n",
        ])->assertOk()->assertJsonPath('settings.meta_title', 'TogoJobs — Emplois au Togo');

        $public = $this->getJson('/api/settings/public');
        $public->assertOk()
            ->assertJsonPath('settings.google_analytics_id', 'G-TEST123456')
            ->assertJsonPath('settings.site_name', 'TogoJobs');

        $this->actingAs($admin, 'sanctum')->putJson('/api/admin/settings', [
            'google_analytics_id' => 'invalid-id',
        ])->assertStatus(422);
    }

    public function test_sitemap_robots_and_share_preview_are_available(): void
    {
        $article = $this->makeArticle();

        $source = Source::create([
            'name' => 'Test Source',
            'base_url' => 'https://example.com',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);
        $job = JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'job-share'),
            'title' => 'Développeur Laravel',
            'company' => 'TogoTech',
            'job_type' => 'CDI',
            'source_url' => 'https://example.com/job',
            'published_at' => now(),
            'status' => 'active',
        ]);

        $this->get('/sitemap.xml')
            ->assertOk()
            ->assertSee('/offres/'.$job->id, false)
            ->assertSee('/observatoire', false)
            ->assertSee('/conseils/'.$article->slug, false);

        $this->get('/robots.txt')
            ->assertOk()
            ->assertSee('Sitemap:', false);

        $this->get('/share/articles/'.$article->slug)
            ->assertOk()
            ->assertSee($article->title, false)
            ->assertSee('og:title', false);

        $this->get('/share/jobs/'.$job->id)
            ->assertOk()
            ->assertSee('Développeur Laravel', false);
    }

    public function test_admin_scrape_runs_synchronously_and_returns_log(): void
    {
        $admin = $this->admin();
        $source = Source::create([
            'name' => 'Mock Sync',
            'base_url' => 'https://togojobs.local/mock',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson("/api/admin/sources/{$source->id}/scrape")
            ->assertOk()
            ->assertJsonPath('log.status', 'success')
            ->assertJsonPath('log.items_found', 4)
            ->assertJsonPath('log.items_created', 4);

        $this->assertDatabaseCount('job_listings', 4);
        $this->assertDatabaseHas('scrape_logs', ['source_id' => $source->id, 'status' => 'success']);
    }

    public function test_admin_can_moderate_jobs_and_get_rich_stats(): void
    {
        $admin = $this->admin();
        $source = Source::create([
            'name' => 'Source Admin',
            'base_url' => 'https://example.com',
            'scraper_type' => 'mock',
            'is_active' => true,
        ]);
        $job = JobListing::create([
            'source_id' => $source->id,
            'external_hash' => hash('sha256', 'job-admin'),
            'title' => 'Comptable',
            'job_type' => 'CDI',
            'source_url' => 'https://example.com/job',
            'status' => 'active',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/stats')
            ->assertOk()
            ->assertJsonStructure(['articles_count', 'published_articles_count', 'categories_count']);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/jobs')
            ->assertOk()
            ->assertJsonPath('jobs.total', 1);

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/admin/jobs/{$job->id}/status", ['status' => 'expired'])
            ->assertOk()
            ->assertJsonPath('job.status', 'expired');

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/admin/jobs/{$job->id}")
            ->assertOk();

        $this->assertDatabaseMissing('job_listings', ['id' => $job->id]);
    }
}
