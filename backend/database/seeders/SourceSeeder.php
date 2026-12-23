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
                'is_active' => false,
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
