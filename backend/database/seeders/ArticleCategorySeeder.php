<?php

namespace Database\Seeders;

use App\Models\ArticleCategory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ArticleCategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Conseils CV', 'description' => 'Rédiger et adapter un CV qui retient l’attention.'],
            ['name' => 'Entretien', 'description' => 'Préparer et réussir vos entretiens d’embauche.'],
            ['name' => 'Marché du travail', 'description' => 'Comprendre les secteurs et tendances au Togo.'],
            ['name' => 'Stages', 'description' => 'Décrocher un stage et valoriser votre expérience.'],
            ['name' => 'Carrière', 'description' => 'Évoluer, négocier et développer ses compétences.'],
            ['name' => 'Sécurité', 'description' => 'Repérer les arnaques et candidater en toute confiance.'],
            ['name' => 'Observatoire', 'description' => 'Les tendances du marché de l’emploi au Togo, mois après mois.'],
        ];

        foreach ($categories as $index => $category) {
            ArticleCategory::updateOrCreate(
                ['slug' => Str::slug($category['name'])],
                [
                    'name' => $category['name'],
                    'description' => $category['description'],
                    'sort_order' => $index + 1,
                ]
            );
        }
    }
}
