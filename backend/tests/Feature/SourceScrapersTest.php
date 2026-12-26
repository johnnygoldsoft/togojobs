<?php

namespace Tests\Feature;

use App\Models\Source;
use App\Models\User;
use App\Services\ScraperManager;
use App\Services\Scrapers\AfriqueEmploisScraper;
use App\Services\Scrapers\EmploiTgScraper;
use App\Services\Scrapers\FreyaConnectScraper;
use App\Services\Scrapers\JaxeTalentsScraper;
use App\Services\Scrapers\OpportuniteEmploisScraper;
use Database\Seeders\SourceSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class SourceScrapersTest extends TestCase
{
    use RefreshDatabase;

    public function test_scraper_manager_resolves_new_source_types(): void
    {
        $manager = app(ScraperManager::class);

        $expected = [
            'emploi_tg' => EmploiTgScraper::class,
            'opportunite_emplois' => OpportuniteEmploisScraper::class,
            'freya_connect' => FreyaConnectScraper::class,
            'jaxe_talents' => JaxeTalentsScraper::class,
            'afrique_emplois' => AfriqueEmploisScraper::class,
        ];

        foreach ($expected as $type => $class) {
            $source = new Source([
                'name' => $type,
                'base_url' => 'https://example.test/jobs',
                'scraper_type' => $type,
            ]);
            $this->assertInstanceOf($class, $manager->resolveScraper($source));
        }
    }

    public function test_source_seeder_registers_new_togo_job_boards(): void
    {
        $this->seed(SourceSeeder::class);

        $this->assertDatabaseHas('sources', [
            'name' => 'Emploi.tg',
            'base_url' => 'https://www.emploi.tg/recherche-jobs-togo',
            'scraper_type' => 'emploi_tg',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('sources', [
            'name' => 'Opportunité Emplois Togo',
            'scraper_type' => 'opportunite_emplois',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('sources', [
            'name' => 'Freya Connect',
            'scraper_type' => 'freya_connect',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('sources', [
            'name' => 'JAXE Talents',
            'scraper_type' => 'jaxe_talents',
            'is_active' => true,
        ]);
        $this->assertDatabaseHas('sources', [
            'name' => 'Afrique Emplois Togo',
            'scraper_type' => 'afrique_emplois',
            'is_active' => true,
        ]);
    }

    public function test_admin_can_create_source_with_dedicated_scraper_type(): void
    {
        $admin = User::create([
            'name' => 'Admin',
            'email' => 'admin-sources@togojobs.tg',
            'password' => Hash::make('admin1234'),
            'role' => 'admin',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/sources', [
                'name' => 'Emploi.tg',
                'base_url' => 'https://www.emploi.tg/recherche-jobs-togo',
                'scraper_type' => 'emploi_tg',
                'is_active' => true,
            ])
            ->assertCreated()
            ->assertJsonPath('source.scraper_type', 'emploi_tg');

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/sources', [
                'name' => 'Invalid',
                'base_url' => 'https://example.test/jobs',
                'scraper_type' => 'unknown',
                'is_active' => true,
            ])
            ->assertStatus(422);
    }

    public function test_emploi_tg_scraper_parses_job_cards(): void
    {
        Http::fake([
            'https://www.emploi.tg/recherche-jobs-togo' => Http::response(<<<'HTML'
                <div class="card card-job">
                    <div class="card-job-detail">
                        <h3><a href="/offre-emploi-togo/developpeur-laravel-123" title="Développeur Laravel">Développeur Laravel</a></h3>
                        <a href="/recruteur/1" class="card-job-company company-name">TogoTech</a>
                        <div class="card-job-description">
                            <p>Nous recherchons un développeur Laravel et MySQL.</p>
                            <a href="#">+plus</a>
                        </div>
                        <ul>
                            <li>Contrat proposé : <strong>CDI</strong></li>
                            <li>Région de : <strong>Lomé</strong></li>
                        </ul>
                        <time datetime="2026-12-26">26.12.2026</time>
                    </div>
                </div>
                HTML, 200),
        ]);

        $source = new Source([
            'name' => 'Emploi.tg',
            'base_url' => 'https://www.emploi.tg/recherche-jobs-togo',
            'scraper_type' => 'emploi_tg',
        ]);

        $items = (new EmploiTgScraper)->scrape($source);

        $this->assertCount(1, $items);
        $this->assertSame('Développeur Laravel', $items[0]['title']);
        $this->assertSame('TogoTech', $items[0]['company']);
        $this->assertSame('Lomé', $items[0]['location']);
        $this->assertSame('CDI', $items[0]['job_type']);
        $this->assertStringContainsString('Laravel et MySQL', $items[0]['summary']);
        $this->assertSame('https://www.emploi.tg/offre-emploi-togo/developpeur-laravel-123', $items[0]['source_url']);
        $this->assertSame('2026-12-26', $items[0]['published_at']);
    }

    public function test_opportunite_emplois_scraper_parses_meta_deadline_and_summary(): void
    {
        Http::fake([
            'https://opportunite-emplois.org/pays/togo/' => Http::response(<<<'HTML'
                <article class="card" data-type="emploi" data-text="community manager lomé réseaux sociaux cdd">
                    <div class="chips"><span class="chip emploi">Emploi</span></div>
                    <h2><a href="/offres/community-manager-lome/">Community Manager</a></h2>
                    <div class="meta">
                        <span>Organisme : <b>GROUPE EDDAP</b></span>
                        <span>Pays : <b>Togo (Lomé)</b></span>
                        <span>Contrat : <b>CDD</b></span>
                    </div>
                    <div class="foot"><span>Date limite : <b>25 décembre 2026</b></span></div>
                </article>
                HTML, 200),
        ]);

        $source = new Source([
            'name' => 'Opportunité Emplois Togo',
            'base_url' => 'https://opportunite-emplois.org/pays/togo/',
            'scraper_type' => 'opportunite_emplois',
        ]);

        $items = (new OpportuniteEmploisScraper)->scrape($source);

        $this->assertCount(1, $items);
        $this->assertSame('Community Manager', $items[0]['title']);
        $this->assertSame('GROUPE EDDAP', $items[0]['company']);
        $this->assertSame('Lomé', $items[0]['location']);
        $this->assertSame('CDD', $items[0]['job_type']);
        $this->assertSame('2026-12-25', $items[0]['deadline_at']);
        $this->assertSame('community manager lomé réseaux sociaux cdd', $items[0]['summary']);
        $this->assertSame('https://opportunite-emplois.org/offres/community-manager-lome/', $items[0]['source_url']);
    }

    public function test_freya_connect_scraper_parses_offer_cards(): void
    {
        Http::fake([
            'https://freya-connect.com/offres' => Http::response(<<<'HTML'
                <ul class="fx-grid">
                    <li>
                        <a class="fx-home-offer-card" href="/offres/cuisiniere-marocaine-lome">
                            <div class="fx-home-offer-body">
                                <div><span class="v4-chip">Vérifié Freya</span><span class="v4-chip v4-chip-rh">CDI</span></div>
                                <h2>Cuisinière — Spécialité Marocaine</h2>
                                <p class="fx-home-offer-loc"><span>Lomé · Lomé · Restauration</span></p>
                                <p class="fx-home-offer-excerpt">Recrutement urgent d'une cuisinière expérimentée.</p>
                            </div>
                        </a>
                    </li>
                </ul>
                HTML, 200),
        ]);

        $source = new Source([
            'name' => 'Freya Connect',
            'base_url' => 'https://freya-connect.com/offres',
            'scraper_type' => 'freya_connect',
        ]);

        $items = (new FreyaConnectScraper)->scrape($source);

        $this->assertCount(1, $items);
        $this->assertSame('Cuisinière — Spécialité Marocaine', $items[0]['title']);
        $this->assertSame('Lomé', $items[0]['location']);
        $this->assertSame('CDI', $items[0]['job_type']);
        $this->assertSame('Restauration', $items[0]['category']);
        $this->assertStringContainsString('cuisinière expérimentée', $items[0]['summary']);
        $this->assertSame('https://freya-connect.com/offres/cuisiniere-marocaine-lome', $items[0]['source_url']);
    }

    public function test_jaxe_talents_scraper_parses_offer_cards(): void
    {
        Http::fake([
            'https://www.jaxetalents.com/offres-emploi' => Http::response(<<<'HTML'
                <div class="jobs-list">
                    <article class="job-search-card">
                        <div>
                            <p class="small"><strong>Recrutement JAXE Talents</strong></p>
                            <p class="eyebrow">CDD</p>
                            <h3><a href="https://www.jaxetalents.com/offres-emploi/responsable-showroom">Responsable showroom (H/F)</a></h3>
                            <p>Hédzranawoé, Lomé</p>
                            <p class="small">Date limite : <time datetime="2027-01-15">15/01/2027</time></p>
                        </div>
                        <a class="button button-small" href="https://www.jaxetalents.com/offres-emploi/responsable-showroom">Voir l'offre</a>
                    </article>
                </div>
                HTML, 200),
        ]);

        $source = new Source([
            'name' => 'JAXE Talents',
            'base_url' => 'https://www.jaxetalents.com/offres-emploi',
            'scraper_type' => 'jaxe_talents',
        ]);

        $items = (new JaxeTalentsScraper)->scrape($source);

        $this->assertCount(1, $items);
        $this->assertSame('Responsable showroom (H/F)', $items[0]['title']);
        $this->assertSame('Hédzranawoé, Lomé', $items[0]['location']);
        $this->assertSame('CDD', $items[0]['job_type']);
        $this->assertSame('2027-01-15', $items[0]['deadline_at']);
        $this->assertSame('https://www.jaxetalents.com/offres-emploi/responsable-showroom', $items[0]['source_url']);
    }

    public function test_afrique_emplois_scraper_parses_posts_and_deadlines(): void
    {
        Http::fake([
            'https://afriqueemplois.com/tg' => Http::response(<<<'HTML'
                <div id="posts-container">
                    <article class="bg-white">
                        <a href="https://afriqueemplois.com/tg/post/45770">
                            <h3>GIP-TOGO recrute un(e) Community Manager</h3>
                            <span>25 janv. 2027</span>
                        </a>
                    </article>
                </div>
                HTML, 200),
        ]);

        $source = new Source([
            'name' => 'Afrique Emplois Togo',
            'base_url' => 'https://afriqueemplois.com/tg',
            'scraper_type' => 'afrique_emplois',
        ]);

        $items = (new AfriqueEmploisScraper)->scrape($source);

        $this->assertCount(1, $items);
        $this->assertSame('GIP-TOGO recrute un(e) Community Manager', $items[0]['title']);
        $this->assertSame('2027-01-25', $items[0]['deadline_at']);
        $this->assertSame('https://afriqueemplois.com/tg/post/45770', $items[0]['source_url']);
    }
}
