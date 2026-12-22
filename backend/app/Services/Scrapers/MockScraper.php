<?php

namespace App\Services\Scrapers;

use App\Contracts\JobScraperInterface;
use App\Models\Source;

class MockScraper implements JobScraperInterface
{
    public function scrape(Source $source): array
    {
        return [
            [
                'title' => 'Développeur Full-Stack Laravel / React (H/F)',
                'company' => 'TogoTech Solutions',
                'location' => 'Lomé',
                'job_type' => 'CDI',
                'category' => 'Informatique & Tech',
                'summary' => 'Rejoignez notre équipe à Lomé pour concevoir des applications web modernes avec Laravel et React.',
                'source_url' => $source->base_url . '/offres/dev-fullstack-laravel-react',
                'published_at' => now()->subDays(1)->toDateTimeString(),
                'deadline_at' => now()->addDays(20)->toDateTimeString(),
            ],
            [
                'title' => 'Stage en Marketing Digital & Community Management',
                'company' => 'Agence Horizon Togo',
                'location' => 'Lomé',
                'job_type' => 'Stage',
                'category' => 'Marketing & Communication',
                'summary' => 'Stage de 6 mois pour accompagner nos clients dans leur stratégie digitale et la gestion des réseaux sociaux.',
                'source_url' => $source->base_url . '/offres/stage-marketing-digital',
                'published_at' => now()->subDays(2)->toDateTimeString(),
                'deadline_at' => now()->addDays(15)->toDateTimeString(),
            ],
            [
                'title' => 'Comptable Senior (CDD 12 mois)',
                'company' => 'Société Togolaise de Distribution',
                'location' => 'Kara',
                'job_type' => 'CDD',
                'category' => 'Finance & Comptabilité',
                'summary' => 'Gestion de la comptabilité générale, déclarations fiscales et suivi de trésorerie pour notre agence de Kara.',
                'source_url' => $source->base_url . '/offres/comptable-senior-kara',
                'published_at' => now()->subDays(3)->toDateTimeString(),
                'deadline_at' => now()->addDays(10)->toDateTimeString(),
            ],
            [
                'title' => 'Consultant Freelance UI/UX Design',
                'company' => 'FinTech Lomé',
                'location' => 'Lomé',
                'job_type' => 'Freelance',
                'category' => 'Design & Produit',
                'summary' => 'Mission freelance pour la refonte de notre application mobile de paiement.',
                'source_url' => $source->base_url . '/offres/consultant-ui-ux-fintech',
                'published_at' => now()->toDateTimeString(),
                'deadline_at' => now()->addDays(25)->toDateTimeString(),
            ],
        ];
    }
}
