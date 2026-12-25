# TogoJobs

Plateforme d’agrégation d’offres d’emploi et de stages au Togo. Le socle utilise Laravel 12, React/TypeScript et Tailwind CSS v4, avec MariaDB/MySQL via XAMPP en local.

Le cahier des charges et la roadmap de développement sont dans [sp_cifications_et_roadmap_togojobs.md](sp_cifications_et_roadmap_togojobs.md).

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
- `GET http://127.0.0.1:8010/sitemap.xml` et `GET http://127.0.0.1:8010/robots.txt` exposent le SEO technique.

## Données de démonstration et administration

1. Renseignez `ADMIN_EMAIL` et `ADMIN_PASSWORD` dans `backend/.env` (voir `backend/.env.example`).
2. Lancez `php artisan migrate --force` puis `php artisan db:seed --force` : sources, catégories d’articles, compte administrateur et articles d’exemple sont créés.
3. Pour générer des offres de démonstration : `php artisan jobs:scrape --source="Mock TogoJobs"`.
4. Connectez-vous sur `http://localhost:5173/connexion` avec le compte administrateur, puis ouvrez `http://localhost:5173/admin`.

L’espace d’administration permet de gérer les sources et le scraping, les offres, les articles (éditeur Markdown, brouillons/programmation/publication, SEO par article), les catégories, les statistiques first-party et les réglages SEO/Analytics (GA4, Meta Pixel, robots.txt, réseaux sociaux).

## Scraping

Le bouton « Scraper » de l’espace admin exécute le scraping immédiatement et affiche le nombre d’offres trouvées et ajoutées, sans worker requis. Le scraping peut aussi être lancé en ligne de commande :

```powershell
Set-Location backend
php artisan jobs:scrape
```

Le scheduler Laravel (`php artisan schedule:run`) lance automatiquement la collecte toutes les 4 heures et l’expiration des offres chaque jour.

## Routes frontend

- `/` accueil, `/offres`, `/offres/:id`
- `/conseils`, `/conseils/:slug`
- `/connexion`, `/profil`
- `/admin` (réservé aux administrateurs)

Pour un déploiement, configurez `FRONTEND_URL`, un compte MySQL dédié avec un mot de passe et ne réutilisez pas le compte `root`. Le serveur web doit rediriger les routes SPA vers `index.html`.
