<?php

namespace Database\Seeders;

use App\Models\Source;
use Illuminate\Database\Seeder;

class SourceSeeder extends Seeder
{
    public function run(): void
    {
        $sources = [
            [
                'name' => 'Mock TogoJobs',
                'base_url' => 'https://togojobs.local/mock',
                'scraper_type' => 'mock',
                'is_active' => false,
            ],
            [
                'name' => 'EmploiTogo',
                'base_url' => 'https://www.emploitogo.info/feed/',
                'scraper_type' => 'rss',
                'is_active' => true,
            ],
            [
                'name' => 'ReliefWeb Togo',
                'base_url' => 'https://reliefweb.int/jobs/rss.xml?search=Togo',
                'scraper_type' => 'rss',
                'is_active' => true,
            ],
            [
                'name' => 'ANPE Togo',
                'base_url' => 'https://www.anpetogo.org',
                'scraper_type' => 'html',
                'is_active' => true,
            ],
            [
                'name' => 'Emploi.tg',
                'base_url' => 'https://www.emploi.tg/recherche-jobs-togo',
                'scraper_type' => 'emploi_tg',
                'is_active' => true,
            ],
            [
                'name' => 'Opportunité Emplois Togo',
                'base_url' => 'https://opportunite-emplois.org/pays/togo/',
                'scraper_type' => 'opportunite_emplois',
                'is_active' => true,
            ],
            [
                'name' => 'Freya Connect',
                'base_url' => 'https://freya-connect.com/offres',
                'scraper_type' => 'freya_connect',
                'is_active' => true,
            ],
            [
                'name' => 'JAXE Talents',
                'base_url' => 'https://www.jaxetalents.com/offres-emploi',
                'scraper_type' => 'jaxe_talents',
                'is_active' => true,
            ],
            [
                'name' => 'Afrique Emplois Togo',
                'base_url' => 'https://afriqueemplois.com/tg',
                'scraper_type' => 'afrique_emplois',
                'is_active' => true,
            ],
        ];

        foreach ($sources as $source) {
            Source::updateOrCreate(
                ['name' => $source['name']],
                $source
            );
        }
    }
}
