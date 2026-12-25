import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { JobCard } from '../components/JobCard'
import { api, trackEvent } from '../lib/api'
import { applySeo } from '../lib/seo'
import { formatDateShort, readingTime } from '../lib/format'
import type { Article, ArticleCategory, JobsResponse, Pagination } from '../lib/types'

export function Home() {
  const navigate = useNavigate()
  const [jobsData, setJobsData] = useState<JobsResponse | null>(null)
  const [articles, setArticles] = useState<Article[]>([])
  const [articleCategories, setArticleCategories] = useState<ArticleCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    applySeo({
      title: 'TogoJobs — Emplois et stages au Togo',
      description:
        'Trouvez votre prochain emploi ou stage au Togo. Offres collectées automatiquement, filtrées par contrat, ville et catégorie.',
      url: window.location.origin,
    })

    Promise.all([
      api<JobsResponse>('/api/jobs?page=1'),
      api<{ articles: Pagination<Article>; categories: ArticleCategory[] }>('/api/articles?page=1'),
    ])
      .then(([jobsRes, articlesRes]) => {
        setJobsData(jobsRes)
        setArticles(articlesRes.articles.data ?? [])
        setArticleCategories(articlesRes.categories ?? [])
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

  return (
    <div>
      {/* Hero */}
      <section className="border-b border-line bg-surface">
        <div className="container-page py-16 sm:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
              Emplois & stages au Togo
            </p>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              Votre prochain poste se trouve ici.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg">
              TogoJobs collecte et catégorise les offres d’emploi et de stages publiées au Togo.
              Recherchez par métier, contrat ou ville, et postulez directement à la source.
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
          </div>

          <dl className="mt-14 grid grid-cols-2 gap-6 border-t border-line pt-8 sm:grid-cols-3">
            <div>
              <dt className="text-sm text-muted">Offres actives</dt>
              <dd className="mt-1 font-display text-3xl font-bold text-ink">{totalJobs}</dd>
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
              CV, entretiens, stages et négociation salariale : des conseils concrets pour le marché togolais.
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
              Suivez le flux RSS de TogoJobs dans votre lecteur préféré ou créez un compte pour
              enregistrer vos favoris et votre CV.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/offres" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-ink transition hover:bg-white/90">
              Voir les offres <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="/feed"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/25 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              S’abonner au flux RSS
            </a>
          </div>
        </div>
      </section>
    </div>
  )
}
