# Kekeli Emploi

Plateforme d’agrégation d’offres d’emploi et de stages au Togo, pensée comme un **accompagnement du candidat, de la recherche à l’entretien** : trouver l’offre, postuler et suivre ses candidatures, recevoir des alertes, préparer son CV et ses entretiens.

Le nom « Kekeli Emploi » est la marque par défaut. Il est modifiable à tout moment depuis l’espace d’administration (`/admin/seo`, réglage `site_name`).

Le socle utilise Laravel 12, React 19 / TypeScript et Tailwind CSS v4, avec MariaDB/MySQL via XAMPP en local. Le cahier des charges initial est dans [sp_cifications_et_roadmap_togojobs.md](sp_cifications_et_roadmap_togojobs.md).

## Fonctionnalités

- **Offres** : collecte automatique (RSS / HTML / mock), déduplication, filtres par métier, contrat, ville et domaine, flux RSS et partage.
- **Confiance** : statut de vérification des offres (`unverified` / `verified` / `suspect`), signalement public des offres douteuses (frais de dossier, fausse entreprise, arnaque, spam), file de modération admin `/admin/signalements`, guide anti-arnaque dans les Conseils, fraîcheur et source affichées.
- **Suivi de candidatures** : ajout automatique au clic sur « Postuler » ou ajout manuel externe, statuts (à postuler, envoyée, relance, entretien, offre, refus, sans réponse), dates de relance, notes, résumé et rappels.
- **Alertes e-mail** : recherches sauvegardées avec fréquence quotidienne ou hebdomadaire, digests e-mail avec lien de désinscription par token, commande `alerts:send` planifiée toutes les heures.
- **Préparation de candidature** : extraction de mots-clés partagée avec le CV, diagnostic CV ↔ offre (mots-clés présents / manquants), checklist des pièces, modèle de lettre de motivation pré-rempli, éditable et copiable.
- **Observatoire** : API publique d’agrégats (secteurs, villes, types de contrats, recruteurs les plus actifs, évolution mensuelle sur 12 mois) avec seuils minimaux et cache, page `/observatoire` et article « Baromètre du mois ».
- **Mon espace à onglets** : Suivi · Alertes · CV & préparation · Sécurité.
- **Administration** : sources et scraping, offres et vérification, signalements, articles (Markdown, brouillons/programmation/publication, SEO par article), catégories, statistiques first-party avec entonnoir d’accompagnement, réglages SEO/Analytics, configuration e-mail et e-mail de test.

## Prérequis

- XAMPP avec Apache et MySQL démarrés depuis le panneau de contrôle.
- PHP 8.2 ou supérieur, Composer, Node.js et npm.

## Base de données XAMPP

La base `job_app` a été créée sur MySQL local. Le backend utilise `127.0.0.1:3306`, l’utilisateur `root` et un mot de passe vide, valeurs habituelles d’une installation XAMPP locale. Les paramètres sont dans `backend/.env`.

Pour recréer la base si nécessaire, ouvrez phpMyAdmin (`http://localhost/phpmyadmin`) et créez `job_app` avec l’interclassement `utf8mb4_unicode_ci`. Si votre compte MySQL a un mot de passe, renseignez `DB_PASSWORD` dans `backend/.env`.

## Démarrer le projet

Ouvrez deux terminaux à la racine du projet.

Terminal 1 — backend Laravel :

```powershell
Set-Location backend
php artisan migrate
php artisan serve --port=8010
```

Terminal 2 — frontend React :

```powershell
Set-Location frontend
npm run dev
```

Ouvrez l’adresse locale affichée par Vite, généralement `http://localhost:5173`. Le proxy Vite transmet `/api` à Laravel sur `http://127.0.0.1:8010`. Le port `8000` étant déjà utilisé sur cette machine, Laravel est lancé sur `8010`.

## Vérification

- `GET http://127.0.0.1:8010/api/health` vérifie l’API et la connexion à MySQL.
- `GET http://127.0.0.1:8010/up` vérifie que Laravel répond.
- `GET http://127.0.0.1:8010/api/jobs` liste les offres actives.
- `GET http://127.0.0.1:8010/api/observatory` expose les agrégats de l’observatoire.
- `GET http://127.0.0.1:8010/sitemap.xml` et `GET http://127.0.0.1:8010/robots.txt` exposent le SEO technique.

## Données de démonstration et administration

1. Renseignez `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `backend/.env` (voir `backend/.env.example`).
2. Lancez `php artisan migrate --force` puis `php artisan db:seed --force` : sources, catégories d’articles (dont « Observatoire »), compte administrateur, réglages de marque et articles d’exemple (dont le « Baromètre du mois ») sont créés. Les seeders sont idempotents.
3. Pour générer des offres de démonstration : `php artisan jobs:scrape --source="Mock TogoJobs"`, ou `php artisan jobs:scrape` pour lancer toutes les sources actives.
4. Connectez-vous sur `http://localhost:5173/connexion` avec le compte administrateur, puis ouvrez `http://localhost:5173/admin`.

## Configuration e-mail et alertes

Les réglages SMTP sont stockés en base et modifiables depuis `/admin/email` : SMTP personnalisé, Gmail / Google Workspace (mot de passe d’application), Brevo, Mailgun ou journal local (`log`). Le mot de passe est chiffré et n’est jamais renvoyé en clair ; un bouton permet d’envoyer un e-mail de test.

- En local, `MAIL_MAILER=log` par défaut : les e-mails sont écrits dans `storage/logs/laravel.log`.
- La configuration enregistrée dans l’admin est appliquée à l’exécution (provider `MailConfigServiceProvider`).
- La commande `php artisan alerts:send` envoie les digests arrivés à échéance (option `--dry-run` pour simuler). Elle est planifiée toutes les heures dans `routes/console.php`.
- Variables d’environnement utiles (voir `backend/.env.example`) : `APP_NAME="Kekeli Emploi"`, `FRONTEND_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`.

## Scraping

Le bouton « Scraper » de l’espace admin exécute le scraping immédiatement et affiche le nombre d’offres trouvées et ajoutées, sans worker requis. Le scraping peut aussi être lancé en ligne de commande :

```powershell
Set-Location backend
php artisan jobs:scrape
```

Le scheduler Laravel (`php artisan schedule:run`) lance automatiquement la collecte toutes les 4 heures, l’expiration des offres chaque jour et l’envoi des alertes chaque heure.

## Routes frontend

- `/` accueil (parcours candidat, aperçu de l’observatoire, dernières offres)
- `/offres`, `/offres/:id` (fiche offre : confiance, signalement, suivi, préparation)
- `/observatoire` (agrégats du marché et baromètre du mois)
- `/conseils`, `/conseils/:slug`
- `/connexion`
- `/profil` — Mon espace à onglets (`?tab=suivi|alertes|preparation|securite`)
- `/mon-espace/candidatures`, `/mon-espace/alertes`, `/mon-espace/preparation`
- `/desinscription-alertes/:token` (désinscription d’une alerte e-mail)
- `/admin` (réservé aux administrateurs) : sources, offres, signalements, articles, catégories, statistiques, SEO & réglages, e-mail & alertes.

## Tests

Les tests Feature utilisent la base MySQL locale et `RefreshDatabase` vide la base : re-seedez et relancez le scraping après les tests.

```powershell
Set-Location backend
php artisan test
Set-Location ..\frontend
npm run build
```

Depuis la racine du projet, après les tests : `php artisan migrate --force`, `php artisan db:seed --force` et `php artisan jobs:scrape`.

## Déploiement

Pour un déploiement, configurez `FRONTEND_URL`, un compte MySQL dédié avec un mot de passe et ne réutilisez pas le compte `root`. Le serveur web doit rediriger les routes SPA vers `index.html`. Configurez le cron `php artisan schedule:run` chaque minute et un worker de queue pour l’envoi des alertes.
