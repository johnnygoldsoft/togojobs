# Spécifications & Roadmap : Plateforme d'Agrégation d'Emplois et Stages au Togo (`TogoJobs`)

Ce document sert de cahier des charges technique et de feuille de route structurée pour un **IDE agentique**. Il décrit l'architecture, les fonctionnalités, le séquençage des tâches en local, les commits Git associés et les étapes de déploiement.

---

## 1. Contexte & Architecture Technique

* **Objectif :** Agréger automatiquement les offres d'emploi et de stages au Togo depuis plusieurs sources web (HTML, RSS, API), les normaliser, éviter les doublons et les exposer via une interface web rapide et des alertes.
* **Stack recommandée :**
  * **Backend / Orchestration :** Laravel 12 (PHP 8.2+)
  * **Scraping :** `symfony/dom-crawler` + `symfony/css-selector` + Laravel `Http` Client (pour HTML/RSS)
  * **Base de données :** MySQL (local : SQLite ou MySQL ; prod : MySQL)
  * **Frontend :** Blade + Livewire ou React (Vite) + Tailwind CSS (mobile-first)
  * **Planification :** Laravel Scheduler (`schedule:run`) + Queues
  * **Hébergement cible :** LWS (cPanel + Cron) ou Railway

---

## 2. Fonctionnalités Principales

### A. Moteur d'Agrégation Automatisé (Core)
* **Gestion des sources :** Table `sources` permettant d'activer/désactiver une source, définir son type (`html`, `rss`, `api`) et suivre son dernier scraping.
* **Collecteurs modulaires :** Architecture basée sur une interface (`JobScraperInterface`) permettant d'ajouter facilement un nouveau site sans modifier le cœur de l'application.
* **Normalisation & Dédoublonnage :**
  * Empreinte unique `external_hash` (`SHA-256` de l'URL source ou du couple `titre + entreprise`).
  * Détection automatique du type de contrat (`Stage`, `CDI`, `CDD`, `Freelance`, `Autre`).
  * Nettoyage des espaces, balises HTML et dates limites.
* **Gestion du cycle de vie :** Commande automatique qui passe les offres dont `deadline_at` est dépassée au statut `expired`.

### B. Interface Utilisateur (Frontend Mobile-First)
* **Liste des offres :** Pagination fluide, cartes épurées (Titre, Entreprise, Ville, Badge type de contrat, Date limite).
* **Recherche & Filtres combinés :** Par mot-clé, type de contrat (`Stage` / `Emploi`), ville (`Lomé`, `Kara`, `Sokodé`, etc.), catégorie/domaine.
* **Fiche détail (Aperçu) :** Affichage du résumé (pas de copie intégrale pour le droit d'auteur) et bouton CTA **« Voir l'offre / Postuler sur [Source] »** redirigeant vers l'URL originale.
* **Favoris locaux :** Sauvegarde d'offres via `localStorage` sans inscription obligatoire.

### C. Distribution & Alertes
* **Flux RSS interne :** Exposition d'un `/feed` propre des dernières offres agrégées.
* **Notification Telegram (Optionnel V1.5) :** Envoi automatique d'un message formaté vers un canal Telegram dès qu'une nouvelle offre `active` est insérée.

### D. Administration & Monitoring
* **Tableau de bord Admin :** Vue sur les sources, le nombre d'offres collectées par source, la date du dernier run et les éventuelles erreurs.
* **Déclenchement manuel :** Bouton pour lancer un scraping immédiat depuis l'admin.
* **Journalisation (Logs) :** Table `scrape_logs` enregistrant le statut (`success`, `failed`), le nombre de nouvelles offres et le message d'erreur éventuel.

---

## 3. Phases de Développement & Commits Git (Local)

> **Instruction pour l'IDE agentique :** Exécute les phases séquentiellement en local. Vérifie que chaque étape fonctionne (tests/migrations) avant de passer au commit suivant.

### Phase 1 : Initialisation & Socle Laravel
* Installer Laravel, configurer `.env` local et Tailwind CSS.
* Installer `symfony/dom-crawler` et `symfony/css-selector`.
* **Commit :** `chore: init laravel project with tailwind and dom-crawler dependencies`

### Phase 2 : Modélisation de la Base de Données
* Créer les migrations, modèles et relations Eloquent :
  * `sources` (id, name, base_url, scraper_type, is_active, last_scraped_at)
  * `jobs` (id, source_id, external_hash unique, title, company, location, job_type, category, summary, source_url, published_at, deadline_at, status)
  * `scrape_logs` (id, source_id, status, items_found, items_created, error_message, executed_at)
* Créer un `SourceSeeder` avec 2-3 sources de test.
* **Commit :** `feat(db): add migrations, models and seeders for sources, jobs and scrape_logs`

### Phase 3 : Architecture du Moteur de Scraping
* Créer le contrat `App\Contracts\JobScraperInterface`.
* Créer un service `App\Services\JobNormalizer` (hash SHA-256, détection `Stage`/contrat, nettoyage de texte).
* Créer un scraper de démonstration (`MockScraper` ou premier scraper réel) et un `ScraperManager`.
* **Commit :** `feat(scraper): implement JobScraperInterface, normalizer and scraper manager`

### Phase 4 : Commandes Artisan & Planification
* Créer la commande `php artisan jobs:scrape {--source=}` pour lancer la collecte et enregistrer les logs.
* Créer la commande `php artisan jobs:expire` pour expirer les offres passées.
* Planifier les commandes dans `routes/console.php` (`everyFourHours`, `daily`).
* **Commit :** `feat(console): add jobs:scrape and jobs:expire commands with scheduler`

### Phase 5 : Interface Publique & Filtres
* Créer le `JobController` (index avec filtres GET, show).
* Concevoir les vues responsive mobile-first : barre de recherche, filtres par type/ville, cartes d'offres, page détail avec redirection source.
* Ajouter la sauvegarde de favoris côté client (`localStorage`).
* **Commit :** `feat(ui): build mobile-first job listing, filters, detail view and local favorites`

### Phase 6 : Administration & Monitoring
* Mettre en place une route admin protégée (authentification basique ou Breeze).
* Afficher l'état des sources, l'historique `scrape_logs` et un bouton « Lancer le scraping ».
* **Commit :** `feat(admin): add dashboard for source management, scrape logs and manual trigger`

### Phase 7 : Flux RSS & Alertes Telegram (Optionnel)
* Ajouter la route `/feed` générant le flux RSS des dernières offres.
* Créer un Listener ou Service `TelegramNotifier` déclenché à la création d'une offre.
* **Commit :** `feat(distribution): add RSS feed endpoint and telegram channel notifier`

### Phase 8 : Tests & Préparation Production
* Écrire des tests Feature pour le dédoublonnage, les filtres et l'expiration des offres.
* Ajouter un `README.md` documentant l'installation locale et l'ajout d'une nouvelle source.
* **Commit :** `test: add feature tests for deduplication, filtering and expiration logic`

---

## 4. Phase de Déploiement (Production)

Une fois la version locale validée sur la branche `main` :

1. **Configuration serveur (LWS cPanel ou Railway) :**
   * Définir les variables d'environnement de production (`APP_ENV=production`, `APP_DEBUG=false`, `DB_*`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`).
2. **Build & Migration :**
   ```bash
   composer install --no-dev --optimize-autoloader
   npm ci && npm run build
   php artisan migrate --force
   php artisan db:seed --class=SourceSeeder --force
   php artisan config:cache && php artisan route:cache && php artisan view:cache
   ```
3. **Automatisation (Cron Job sur cPanel) :**
   ```bash
   * * * * * cd /chemin/vers/projet && php artisan schedule:run >> /dev/null 2>&1
   ```
4. **Commit de configuration déploiement (si Dockerfile/Procfile/script utilisé) :**
   * **Commit :** `chore(deploy): add production deployment configuration and cron setup docs`