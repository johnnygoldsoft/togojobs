<?php

namespace Database\Seeders;

use App\Models\Article;
use App\Models\ArticleCategory;
use App\Models\User;
use Illuminate\Database\Seeder;

class ArticleSeeder extends Seeder
{
    public function run(): void
    {
        $authorId = User::query()->where('role', 'admin')->value('id');

        $articles = [
            [
                'title' => 'Rédiger un CV qui passe les filtres au Togo',
                'slug' => 'rediger-un-cv-qui-passe-les-filtres-au-togo',
                'category' => 'Conseils CV',
                'excerpt' => 'Les recruteurs togolais passent moins d’une minute sur un CV. Voici une structure claire pour capter leur attention.',
                'content' => "## Un CV lisible avant tout\n\nUn recruteur consacre souvent moins d’une minute à la première lecture. Votre CV doit donc être **clair, court et orienté résultats**.\n\n## La structure recommandée\n\n- Un en-tête avec votre nom, votre métier et vos coordonnées\n- Une accroche de 3 lignes qui résume votre valeur\n- Vos expériences les plus récentes, avec des résultats chiffrés\n- Vos compétences clés et vos langues\n- Votre formation\n\n## Les erreurs à éviter\n\n1. Les paragraphes trop longs\n2. Les compétences non vérifiables\n3. Les fautes d’orthographe\n\nAdaptez toujours votre CV à l’offre visée : reprenez les mots-clés de l’annonce.",
                'meta_title' => 'CV efficace au Togo : structure et conseils pratiques',
                'meta_description' => 'Découvrez comment structurer un CV clair et percutant pour les recruteurs au Togo.',
            ],
            [
                'title' => 'Réussir son entretien d’embauche : le guide en 7 questions',
                'slug' => 'reussir-son-entretien-embauche-7-questions',
                'category' => 'Entretien',
                'excerpt' => 'Préparez vos réponses aux questions les plus fréquentes et posez les bonnes questions à votre tour.',
                'content' => "## Préparez votre récit\n\nUn entretien réussi se prépare. Résumez votre parcours en deux minutes : **qui vous êtes, ce que vous avez réalisé, ce que vous cherchez**.\n\n## Les questions classiques\n\n- Parlez-moi de vous\n- Pourquoi ce poste et cette entreprise ?\n- Quelles sont vos forces et vos axes d’amélioration ?\n- Décrivez une difficulté et comment vous l’avez gérée\n\n## Les questions à poser\n\nL’entretien est aussi fait pour vous. Demandez comment se mesure la réussite dans le poste, comment l’équipe est organisée et quelles sont les prochaines étapes.\n\nRelisez l’offre et préparez un exemple concret pour chaque compétence demandée.",
                'meta_title' => 'Entretien d’embauche : questions et préparation',
                'meta_description' => 'Guide pratique pour préparer votre entretien d’embauche et répondre aux questions fréquentes.',
            ],
            [
                'title' => 'Stages au Togo : comment décrocher sa première expérience',
                'slug' => 'stages-au-togo-premiere-experience',
                'category' => 'Stages',
                'excerpt' => 'Un stage se décroche en montrant un vrai intérêt, une candidature ciblée et un projet personnel concret.',
                'content' => "## Ciblez peu, mais bien\n\nÉvitez les candidatures identiques envoyées partout. Choisissez quelques structures qui vous intéressent vraiment et personnalisez chaque message.\n\n## Que mettre en avant quand on a peu d’expérience ?\n\n- Vos projets académiques ou personnels\n- Votre bénévolat et vos associations\n- Vos outils maîtrisés et vos certifications\n\n## Le message de candidature\n\nSur trois ou quatre lignes : présentez-vous, expliquez pourquoi cette structure vous intéresse et proposez une période de stage précise. Relancez poliment après une semaine si vous n’avez pas de réponse.",
                'meta_title' => 'Trouver un stage au Togo : conseils concrets',
                'meta_description' => 'Comment cibler, candidater et décrocher un stage au Togo.',
            ],
            [
                'title' => 'Négocier son salaire : les repères à connaître',
                'slug' => 'negocier-son-salaire-reperes',
                'category' => 'Carrière',
                'excerpt' => 'Une négociation se prépare avec des faits, une fourchette réaliste et une posture professionnelle.',
                'content' => "## Préparez votre fourchette\n\nRenseignez-vous sur les pratiques du secteur et sur le niveau de responsabilité du poste. Fixez un **plancher acceptable** et un **objectif réaliste**.\n\n## Le moment et la forme\n\nLa négociation salariale intervient naturellement après une proposition d’embauche. Restez factuel : parlez de votre expérience, des responsabilités du poste et de votre valeur ajoutée.\n\n## Au-delà du salaire\n\nPensez aussi aux avantages : primes, formation, télétravail, période d’essai, perspectives d’évolution.",
                'meta_title' => 'Négocier son salaire : méthode et conseils',
                'meta_description' => 'Préparer et mener une négociation salariale professionnelle.',
            ],
        ];

        foreach ($articles as $index => $data) {
            $category = ArticleCategory::where('name', $data['category'])->first();

            Article::updateOrCreate(
                ['slug' => $data['slug']],
                [
                    'title' => $data['title'],
                    'category_id' => $category?->id,
                    'category' => $data['category'],
                    'excerpt' => $data['excerpt'],
                    'content' => $data['content'],
                    'status' => 'published',
                    'is_published' => true,
                    'published_at' => now()->subDays($index + 1),
                    'author_id' => $authorId,
                    'meta_title' => $data['meta_title'],
                    'meta_description' => $data['meta_description'],
                ]
            );
        }
    }
}
