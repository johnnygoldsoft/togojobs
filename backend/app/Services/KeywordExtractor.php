<?php

namespace App\Services;

use App\Models\JobListing;
use App\Models\User;
use Illuminate\Support\Str;
use Smalot\PdfParser\Parser;
use Throwable;

class KeywordExtractor
{
    private const MIN_LENGTH = 3;

    private const STOPWORDS = [
        'les', 'des', 'une', 'aux', 'par', 'sur', 'est', 'sont', 'ete', 'etre', 'ont',
        'nos', 'vos', 'ses', 'son', 'sa', 'leur', 'leurs', 'nous', 'vous', 'elle', 'ils', 'elles',
        'mon', 'ton', 'mes', 'tes', 'ces', 'cet', 'cette', 'pour', 'avec', 'dans', 'plus',
        'sans', 'sous', 'entre', 'vers', 'chez', 'que', 'qui', 'quoi', 'dont', 'ou', 'et',
        'en', 'au', 'du', 'de', 'la', 'le', 'un', 'ne', 'pas', 'se', 'ce', 'il', 'je', 'me',
        'te', 'si', 'the', 'and', 'for', 'with', 'from', 'that', 'this', 'have', 'will',
        'your', 'about', 'work', 'are', 'you', 'our', 'not', 'but', 'all', 'can', 'job',
        'poste', 'emploi', 'stage', 'mission', 'missions', 'profil', 'offre', 'societe',
        'entreprise', 'recherche', 'recherchons', 'recrute', 'recrutement', 'candidat',
        'candidate', 'candidature', 'lettre', 'motivation', 'minimum', 'maximum', 'salaire',
        'avantages', 'description', 'responsabilites', 'competences', 'competence',
        'experience', 'experiences', 'diplome', 'diplomes', 'licence', 'master',
        'bac', 'ans', 'annee', 'annees', 'togo', 'lome', 'kara', 'temps', 'plein', 'contrat',
        'cdi', 'cdd', 'freelance', 'autre', 'autres', 'tous', 'toutes', 'tout', 'toute',
        'selon', 'apres', 'avant', 'lors', 'ainsi', 'comme', 'aussi', 'tres', 'bien', 'bonne',
        'bon', 'niveau', 'dans', 'votre', 'notre', 'vous', 'sera', 'seront', 'doit', 'doivent',
        'permet', 'permettre', 'assurer', 'assure', 'participer', 'participe', 'contribuer',
        'contribue', 'travailler', 'travail', 'mettre', 'place', 'mise', 'oeuvre', 'cette',
        'offre', 'date', 'lieu', 'type', 'temps', 'duree', 'debut', 'fin', 'contact',
        'merci', 'bienvenue', 'rejoindre', 'rejoignez', 'venir', 'voir', 'plus', 'info',
        'infos', 'details', 'detail', 'annonce', 'reference', 'ref', 'www', 'http', 'https',
        'com', 'org', 'net', 'mail', 'email', 'tel', 'telephone', 'adresse',
        'etc', 'aujourd', 'hui', 'present', 'actuel', 'actuelle', 'actuellement',
        'postes', 'charge', 'charges', 'chargee', 'cadre', 'trice',
        'gmail', 'hotmail', 'outlook', 'yahoo',
        'janvier', 'fevrier', 'mars', 'avril', 'mai', 'juin', 'juillet', 'aout',
        'septembre', 'octobre', 'novembre', 'decembre',
    ];

    private const CV_KEYWORDS_LIMIT = 300;

    /** @var array<string, true> */
    private array $stopwordMap;

    public function __construct()
    {
        $this->stopwordMap = [];
        foreach (self::STOPWORDS as $word) {
            $this->stopwordMap[$this->normalize($word)] = true;
        }
    }

    public function normalize(string $word): string
    {
        return mb_strtolower(Str::ascii(trim($word)));
    }

    /**
     * Retourne une map clé normalisée => mot affichable (minuscule).
     *
     * @return array<string, string>
     */
    public function extract(string $text): array
    {
        $map = [];

        foreach ($this->tokens($text) as $token) {
            $key = $this->normalize($token);
            if ($key === '' || isset($this->stopwordMap[$key]) || isset($map[$key])) {
                continue;
            }

            $map[$key] = $token;
        }

        return $map;
    }

    /**
     * @return array<int, string>
     */
    public function keywords(string $text): array
    {
        return array_values($this->extract($text));
    }

    /**
     * Mots-clés classés par fréquence décroissante (puis ordre d'apparition).
     * Les compétences répétées dans un CV remontent ainsi en tête de liste.
     *
     * @return array<int, string>
     */
    public function rankedKeywords(string $text, int $limit = self::CV_KEYWORDS_LIMIT): array
    {
        $counts = [];
        $order = [];
        $labels = [];
        $position = 0;

        foreach ($this->tokens($text) as $token) {
            $key = $this->normalize($token);
            if ($key === '' || isset($this->stopwordMap[$key])) {
                continue;
            }
            if (! isset($counts[$key])) {
                $counts[$key] = 0;
                $order[$key] = $position++;
                $labels[$key] = $token;
            }
            $counts[$key]++;
        }

        $keys = array_keys($counts);
        usort($keys, static function (string $a, string $b) use ($counts, $order): int {
            return ($counts[$b] <=> $counts[$a]) ?: ($order[$a] <=> $order[$b]);
        });

        return array_map(
            static fn (string $key): string => $labels[$key],
            array_slice($keys, 0, $limit)
        );
    }

    /**
     * @return array<int, string>
     */
    public function extractFromPdf(string $absolutePath): array
    {
        try {
            $pdf = (new Parser())->parseFile($absolutePath);
            $text = $pdf->getText();
        } catch (Throwable) {
            return [];
        }

        return $this->rankedKeywords($text);
    }

    /**
     * @return array<int, string>
     */
    private function tokens(string $text): array
    {
        $raw = preg_split('/[^\p{L}\p{N}+#]+/u', mb_strtolower($text), -1, PREG_SPLIT_NO_EMPTY) ?: [];
        $tokens = [];

        foreach ($raw as $token) {
            $token = trim($token);
            if (mb_strlen($token) < self::MIN_LENGTH || preg_match('/^\d+$/', $token)) {
                continue;
            }
            if (str_starts_with($token, '+') || str_starts_with($token, '#')) {
                continue;
            }
            $tokens[] = $token;
        }

        return $tokens;
    }

    /**
     * @return array<string, array{label: string, weight: int}>
     */
    private function jobKeywordWeights(JobListing $job): array
    {
        $weights = [];

        foreach ($this->extract((string) $job->title) as $key => $label) {
            $weights[$key] = ['label' => $label, 'weight' => 3];
        }
        foreach ($this->extract((string) $job->summary) as $key => $label) {
            if (! isset($weights[$key])) {
                $weights[$key] = ['label' => $label, 'weight' => 1];
            }
        }

        return $weights;
    }

    /**
     * @return array<string, string>
     */
    public function jobKeywordMap(JobListing $job): array
    {
        return array_map(
            static fn (array $entry): string => $entry['label'],
            $this->jobKeywordWeights($job)
        );
    }

    /**
     * @return array<int, string>
     */
    public function jobKeywords(JobListing $job): array
    {
        return array_values($this->jobKeywordMap($job));
    }

    /**
     * @param array<int, string> $keywords
     * @return array<string, true>
     */
    public function keys(array $keywords): array
    {
        $keys = [];
        foreach ($keywords as $keyword) {
            $key = $this->normalize((string) $keyword);
            if ($key !== '') {
                $keys[$key] = true;
            }
        }

        return $keys;
    }

    /**
     * @param array<int, string> $cvKeywords
     */
    public function matchScore(array $cvKeywords, JobListing $job): int
    {
        return $this->scoreFromWeights($this->keys($cvKeywords), $this->jobKeywordWeights($job));
    }

    /**
     * @param array<string, true> $cvKeys
     * @param array<string, array{label: string, weight: int}> $weights
     */
    private function scoreFromWeights(array $cvKeys, array $weights): int
    {
        if (empty($weights)) {
            return 0;
        }

        $total = 0;
        $matched = 0;
        foreach ($weights as $key => $entry) {
            $total += $entry['weight'];
            if (isset($cvKeys[$key])) {
                $matched += $entry['weight'];
            }
        }

        if ($total === 0) {
            return 0;
        }

        return min(99, (int) round(($matched / $total) * 100));
    }

    /**
     * @param array<int, string> $cvKeywords
     * @param iterable<int, JobListing> $jobs
     * @return array<int, int>
     */
    public function scoresForJobs(array $cvKeywords, iterable $jobs): array
    {
        $scores = [];
        foreach ($jobs as $job) {
            $scores[$job->id] = $this->matchScore($cvKeywords, $job);
        }
        arsort($scores);

        return $scores;
    }

    /**
     * @param array<int, string> $cvKeywords
     * @return array<string, mixed>
     */
    public function diagnose(array $cvKeywords, JobListing $job): array
    {
        $weights = $this->jobKeywordWeights($job);
        $cvKeys = $this->keys($cvKeywords);

        $matched = [];
        $missing = [];
        foreach ($weights as $key => $entry) {
            if (isset($cvKeys[$key])) {
                $matched[] = $entry['label'];
            } else {
                $missing[] = $entry['label'];
            }
        }

        return [
            'keywords_count' => count($weights),
            'score' => $this->scoreFromWeights($cvKeys, $weights),
            'matched' => array_slice($matched, 0, 20),
            'missing' => array_slice($missing, 0, 20),
            'matched_count' => count($matched),
            'missing_count' => count($missing),
            'cv_keywords_count' => count($cvKeys),
        ];
    }

    /**
     * @return array<int, array{key: string, label: string, hint: string}>
     */
    public function checklist(): array
    {
        return [
            [
                'key' => 'cv',
                'label' => 'CV à jour, adapté à cette offre (PDF)',
                'hint' => 'Mettez en avant les expériences et compétences en lien avec l’annonce.',
            ],
            [
                'key' => 'lettre',
                'label' => 'Lettre de motivation personnalisée',
                'hint' => 'Reprenez les mots-clés de l’offre et adaptez le modèle proposé.',
            ],
            [
                'key' => 'diplomes',
                'label' => 'Copies des diplômes ou attestations',
                'hint' => 'Scannez les documents demandés dans l’annonce (PDF ou photos lisibles).',
            ],
            [
                'key' => 'references',
                'label' => 'Références professionnelles',
                'hint' => 'Préparez 2 contacts : nom, fonction, téléphone et e-mail.',
            ],
            [
                'key' => 'identite',
                'label' => 'Pièce d’identité (si demandée)',
                'hint' => 'Ne transmettez jamais de données bancaires ni d’argent pour postuler.',
            ],
            [
                'key' => 'portfolio',
                'label' => 'Portfolio ou réalisations',
                'hint' => 'Utile pour les métiers créatifs, techniques ou commerciaux.',
            ],
        ];
    }

    /**
     * @param array<int, string> $matched
     * @param array<int, string> $missing
     */
    public function coverLetterTemplate(?User $user, JobListing $job, array $matched = [], array $missing = []): string
    {
        $name = $user?->name ?: '[Votre nom]';
        $company = $job->company ?: '[Nom de l’entreprise]';
        $location = $job->location ?: 'au Togo';

        $skills = array_slice($matched, 0, 5);
        if (empty($skills)) {
            $skills = array_slice($user?->cv_keywords ?? [], 0, 5);
        }

        $strengths = ! empty($skills)
            ? 'Mon parcours m’a permis de développer des compétences en '.implode(', ', $skills).', que je pourrai mobiliser rapidement sur ce poste.'
            : 'Mon parcours et ma motivation me permettront de contribuer rapidement à vos équipes.';

        $missingParagraph = '';
        if (! empty($missing)) {
            $toDevelop = array_slice($missing, 0, 4);
            $missingParagraph = "\n\nJe serai également attentif(ve) à renforcer rapidement mes compétences sur : ".implode(', ', $toDevelop).', en m’appuyant sur les ressources et l’expérience de l’équipe.';
        }

        return implode("\n", array_filter([
            'Objet : Candidature au poste de '.$job->title,
            '',
            'Madame, Monsieur,',
            '',
            'Je vous adresse ma candidature pour le poste de '.$job->title.' au sein de '.$company.', basé à '.$location.'.',
            '',
            $strengths.$missingParagraph,
            '',
            'Je reste à votre disposition pour un entretien afin d’échanger sur ma motivation et sur la valeur que je peux apporter à vos équipes.',
            '',
            'Dans l’attente de votre retour, je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
            '',
            $name,
        ]));
    }
}
