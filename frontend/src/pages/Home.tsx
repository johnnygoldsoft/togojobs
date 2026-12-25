import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  BarChart3,
  Bell,
  FileText,
  ListChecks,
  MapPin,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react'
import { JobCard } from '../components/JobCard'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDateShort, readingTime } from '../lib/format'
import type {
  Article,
  ArticleCategory,
  JobsResponse,
  ObservatoryOverview,
  Pagination,
} from '../lib/types'

const steps = [
  {
    icon: Search,
    title: 'Trouvez l’offre',
    text: 'Recherchez parmi les offres d’emploi et de stages collectées au Togo, par métier, contrat, ville ou domaine.',
    link: '/offres',
    linkLabel: 'Explorer les offres',
  },
  {
    icon: ListChecks,
    title: 'Postulez et suivez',
    text: 'Ajoutez une candidature en un clic depuis une offre, ou manuellement. Suivez chaque étape et vos relances.',
    link: '/mon-espace/candidatures',
    linkLabel: 'Ouvrir mon suivi',
  },
  {
    icon: Bell,
    title: 'Recevez vos alertes',
    text: 'Enregistrez vos recherches pour recevoir par e-mail les nouvelles offres qui vous correspondent.',
    link: '/offres',
    linkLabel: 'Créer une alerte',
  },
  {
    icon: FileText,
    title: 'Préparez l’entretien',
    text: 'Comparez votre CV aux mots-clés de l’offre, cochez votre checklist et adaptez un modèle de lettre.',
    link: '/mon-espace/preparation',
    linkLabel: 'Préparer ma candidature',
  },
]

export function Home() {
  const navigate = useNavigate()
  const [jobsData, setJobsData] = useState<JobsResponse | null>(null)
  const [articles, setArticles] = useState<Article[]>([])
  const [articleCategories, setArticleCategories] = useState<ArticleCategory[]>([])
  const [observatory, setObservatory] = useState<ObservatoryOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    const siteName = getSiteName()
    applySeo({
      title: `${siteName} — Offres d’emploi et de stages au Togo`,
      description:
        'Trouvez votre prochain emploi ou stage au Togo, suivez vos candidatures, recevez des alertes e-mail et préparez vos entretiens.',
      url: window.location.origin,
    })

    Promise.all([
      api<JobsResponse>('/api/jobs?page=1'),
      api<{ articles: Pagination<Article>; categories: ArticleCategory[] }>('/api/articles?page=1'),
      api<ObservatoryOverview>('/api/observatory').catch(() => null),
    ])
      .then(([jobsRes, articlesRes, obsRes]) => {
        setJobsData(jobsRes)
        setArticles(articlesRes.articles.data ?? [])
        setArticleCategories(articlesRes.categories ?? [])
        setObservatory(obsRes)
      })
      .catch(() => setError('Impossible de charger les données pour le moment.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const q = query.trim()
    if (q) trackEvent('job_search', { metadata: { q } })
    navigate(q ? `/offres?q=${encodeURIComponent(q)}` : '/offres')
  }

  const jobCategories = jobsData?.categories ?? []
  const locations = jobsData?.locations ?? []
  const totalJobs = jobsData?.jobs.total ?? 0
  const siteName = getSiteName()

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-line bg-surface">
        <div className="container-page py-16 sm:py-20 lg:py-24">
          <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                Emplois & stages au Togo · De la recherche à l’entretien
              </p>
              <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
                Votre prochain poste, du premier clic à l’entretien.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg">
                {siteName} rassemble les offres d’emploi et de stages collectées au Togo, puis vous
                accompagne pour postuler : suivi de candidatures, alertes e-mail, préparation du CV et
                de l’entretien.
              </p>

              <form onSubmit={handleSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Poste, entreprise ou compétence…"
                    className="input !py-3.5 !pl-10"
                    aria-label="Rechercher une offre"
                  />
                </div>
                <button type="submit" className="btn-primary !px-6 !py-3.5">
                  Rechercher
                </button>
              </form>

              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                <span>Recherches fréquentes :</span>
                <Link to="/offres?job_type=Stage" className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                  Stages
                </Link>
                <Link to="/offres?job_type=CDI" className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                  CDI
                </Link>
                <Link to="/offres?location=Lom%C3%A9" className="text-ink-soft underline-offset-4 hover:text-ink hover:underline">
                  Lomé
                </Link>
              </div>

              <ul className="mt-8 grid grid-cols-1 gap-3 text-sm text-ink-soft sm:grid-cols-2">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  Annonces vérifiées et signalement des offres douteuses
                </li>
                <li className="flex items-start gap-2">
                  <ListChecks className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  Suivi de candidatures et rappels de relance
                </li>
                <li className="flex items-start gap-2">
                  <Bell className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  Alertes e-mail sur vos recherches sauvegardées
                </li>
                <li className="flex items-start gap-2">
                  <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  Diagnostic CV, checklist et modèle de lettre
                </li>
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="card p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  Le marché en un coup d’œil
                </p>
                <dl className="mt-5 grid grid-cols-2 gap-6">
                  <div>
                    <dt className="text-sm text-muted">Offres actives</dt>
                    <dd className="mt-1 font-display text-3xl font-bold text-ink">{totalJobs}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">Nouvelles cette semaine</dt>
                    <dd className="mt-1 font-display text-3xl font-bold text-ink">
                      {observatory?.totals.new_this_week ?? '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">Villes couvertes</dt>
                    <dd className="mt-1 font-display text-3xl font-bold text-ink">{locations.length}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted">Domaines d’emploi</dt>
                    <dd className="mt-1 font-display text-3xl font-bold text-ink">{jobCategories.length}</dd>
                  </div>
                </dl>
                <div className="mt-6 border-t border-line pt-4">
                  <Link
                    to="/observatoire"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent"
                  >
                    Consulter l’Observatoire <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Journey */}
      <section className="container-page py-16">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Comment ça marche</p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            Un accompagnement, pas seulement une liste d’annonces
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            De la première recherche jusqu’à l’entretien, chaque étape est pensée pour vous faire gagner
            du temps et ne rien oublier.
          </p>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <article key={step.title} className="card flex flex-col p-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent-soft text-accent">
                <step.icon className="h-4.5 w-4.5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold leading-snug text-ink">{step.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-6 text-muted">{step.text}</p>
              <Link
                to={step.link}
                className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-accent hover:underline"
              >
                {step.linkLabel} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </article>
          ))}
        </div>
      </section>

      {/* Observatory preview */}
      <section className="border-y border-line bg-surface">
        <div className="container-page py-16">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Observatoire</p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
                Ce mois-ci sur le marché
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Les secteurs, villes et contrats qui publient le plus d’offres actives, calculés à partir
                des annonces collectées.
              </p>
            </div>
            <Link
              to="/observatoire"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent"
            >
              Tout l’observatoire <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {observatory &&
          observatory.sectors.length === 0 &&
          observatory.cities.length === 0 &&
          observatory.contracts.length === 0 ? (
            <p className="card mt-8 p-6 text-sm text-muted">
              L’observatoire se remplit au fil des offres collectées. Revenez bientôt pour découvrir les
              premières tendances.
            </p>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              <div className="card p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <BarChart3 className="h-4 w-4 text-accent" /> Secteurs
                </p>
                <ul className="mt-4 space-y-2.5">
                  {(observatory?.sectors ?? []).slice(0, 5).map((row) => (
                    <li key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-ink-soft">{row.label}</span>
                      <span className="shrink-0 font-semibold text-ink">{row.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <MapPin className="h-4 w-4 text-accent" /> Villes
                </p>
                <ul className="mt-4 space-y-2.5">
                  {(observatory?.cities ?? []).slice(0, 5).map((row) => (
                    <li key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-ink-soft">{row.label}</span>
                      <span className="shrink-0 font-semibold text-ink">{row.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card p-5">
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <TrendingUp className="h-4 w-4 text-accent" /> Contrats
                </p>
                <ul className="mt-4 space-y-2.5">
                  {(observatory?.contracts ?? []).slice(0, 5).map((row) => (
                    <li key={row.label} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 truncate text-ink-soft">{row.label}</span>
                      <span className="shrink-0 font-semibold text-ink">{row.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Latest jobs */}
      <section className="container-page py-16">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Offres</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
              Dernières offres publiées
            </h2>
            <p className="mt-2 text-sm text-muted">
              Mises à jour automatiquement depuis nos sources partenaires.
            </p>
          </div>
          <Link to="/offres" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent">
            Toutes les offres <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {error && <p className="card p-5 text-sm text-danger">{error}</p>}

        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card h-44 animate-pulse bg-black/[0.02]" />
            ))}
          </div>
        ) : (jobsData?.jobs.data.length ?? 0) === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Aucune offre active pour le moment. Revenez bientôt.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {jobsData!.jobs.data.slice(0, 6).map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      {/* Job categories */}
      {jobCategories.length > 0 && (
        <section className="border-y border-line bg-surface">
          <div className="container-page py-16">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Domaines</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
              Parcourir par domaine
            </h2>
            <div className="mt-8 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {jobCategories.map((category) => (
                <Link
                  key={category}
                  to={`/offres?category=${encodeURIComponent(category)}`}
                  className="group flex items-center justify-between border-b border-line py-3.5 text-sm font-medium text-ink-soft transition hover:text-ink"
                >
                  <span>{category}</span>
                  <ArrowRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent" />
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Articles */}
      <section className="container-page py-16">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Conseils</p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
              Guides pour votre carrière
            </h2>
            <p className="mt-2 text-sm text-muted">
              CV, entretiens, stages, sécurité et baromètre du mois : des conseils concrets pour le marché
              togolais.
            </p>
          </div>
          <Link to="/conseils" className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:text-accent">
            Tous les articles <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {articles.length === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Les premiers articles arrivent bientôt.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {articles.slice(0, 3).map((article) => (
              <article key={article.id} className="card flex flex-col p-5 transition hover:border-line-strong">
                <p className="text-xs font-semibold uppercase tracking-wide text-accent">
                  {article.category_name || article.category}
                </p>
                <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink">
                  <Link to={`/conseils/${article.slug}`} className="hover:text-accent">
                    {article.title}
                  </Link>
                </h3>
                {article.excerpt && (
                  <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-ink-soft">
                    {article.excerpt}
                  </p>
                )}
                <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
                  <span>{formatDateShort(article.published_at)}</span>
                  <span>{readingTime(article.content)} min de lecture</span>
                </div>
              </article>
            ))}
          </div>
        )}
        {articleCategories.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
            <span>Catégories :</span>
            {articleCategories.map((cat) => (
              <Link
                key={cat.id}
                to={`/conseils?category=${cat.slug}`}
                className="text-ink-soft underline-offset-4 hover:text-ink hover:underline"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="bg-ink text-white">
        <div className="container-page flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Ne manquez plus aucune offre.
            </h2>
            <p className="mt-2 text-sm leading-6 text-white/70">
              Créez un compte pour suivre vos candidatures, enregistrer vos alertes e-mail et préparer
              vos entretiens. Ou suivez le flux RSS de {siteName} dans votre lecteur préféré.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/offres" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-white/90">
              Voir les offres <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/profil"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Ouvrir mon espace
            </Link>
            <a
              href="/feed"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Flux RSS
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
