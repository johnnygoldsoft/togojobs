import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BarChart3, Building2, MapPin, TrendingDown, TrendingUp } from 'lucide-react'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDate, formatDateShort } from '../lib/format'
import type { Article, ObservatoryOverview, ObservatoryRankRow, Pagination } from '../lib/types'

function RankBars({
  rows,
  emptyText,
  barClass = 'bg-accent/70',
  showRank = false,
}: {
  rows: ObservatoryRankRow[]
  emptyText: string
  barClass?: string
  showRank?: boolean
}) {
  if (rows.length === 0) {
    return <p className="mt-4 text-sm leading-6 text-muted">{emptyText}</p>
  }
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <ul className="mt-4 space-y-3.5">
      {rows.map((row, index) => (
        <li key={row.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium text-ink">
              {showRank && <span className="mr-1.5 text-muted">{index + 1}.</span>}
              {row.label}
            </span>
            <span className="shrink-0 text-xs text-muted">
              <span className="font-semibold text-ink">{row.count}</span> offre{row.count > 1 ? 's' : ''} ·{' '}
              {row.share} %
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/[0.05]">
            <div
              className={`h-full rounded-full ${barClass}`}
              style={{ width: `${Math.max(4, Math.round((row.count / max) * 100))}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Observatory() {
  const [data, setData] = useState<ObservatoryOverview | null>(null)
  const [article, setArticle] = useState<Article | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const siteName = getSiteName()
    applySeo({
      title: `Observatoire de l’emploi au Togo — ${siteName}`,
      description:
        'Secteurs qui recrutent, villes qui embauchent, types de contrats et évolution mensuelle des offres d’emploi et de stages au Togo.',
      url: `${window.location.origin}/observatoire`,
    })
    trackEvent('observatory_view', { path: '/observatoire', subject_type: 'page' })

    Promise.all([
      api<ObservatoryOverview>('/api/observatory'),
      api<{ articles: Pagination<Article> }>('/api/articles?category=observatoire&page=1').catch(() => null),
    ])
      .then(([obs, articlesRes]) => {
        setData(obs)
        const found =
          articlesRes?.articles.data.find((a) => a.slug === 'barometre-emploi-togo-mois') ??
          articlesRes?.articles.data[0] ??
          null
        setArticle(found)
      })
      .catch(() => setError('Impossible de charger les données de l’observatoire pour le moment.'))
      .finally(() => setLoading(false))
  }, [])

  const thresholdLists = data?.thresholds.lists ?? 3
  const thresholdContracts = data?.thresholds.contracts ?? 2
  const maxMonthly = data ? Math.max(1, ...data.monthly.map((m) => m.count)) : 1

  return (
    <div>
      <section className="border-b border-line bg-surface">
        <div className="container-page py-12 sm:py-16">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Observatoire</p>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl lg:text-5xl">
            Le marché de l’emploi au Togo, en chiffres
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
            Une photographie mensuelle des offres d’emploi et de stages actives collectées sur la
            plateforme : secteurs, villes, contrats et recruteurs. Les agrégats sont anonymisés et
            n’affichent que les catégories suffisamment représentées.
          </p>
          {data && (
            <div className="mt-8 grid grid-cols-2 gap-5 border-t border-line pt-6 sm:grid-cols-3 lg:grid-cols-6">
              <div>
                <p className="text-xs text-muted">Offres actives</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.active_jobs}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Vérifiées par l’équipe</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.verified_jobs}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Nouvelles (7 jours)</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.new_this_week}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Entreprises</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.companies}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Villes</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.cities}</p>
              </div>
              <div>
                <p className="text-xs text-muted">Secteurs</p>
                <p className="mt-1 font-display text-2xl font-bold text-ink">{data.totals.sectors}</p>
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="container-page py-12 sm:py-16">
        {loading && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="card h-56 animate-pulse bg-black/[0.02]" />
            ))}
          </div>
        )}

        {error && <p className="card p-5 text-sm text-danger">{error}</p>}

        {data && (
          <>
            <section className="card p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                    Tendance du mois
                  </p>
                  <h2 className="mt-1.5 font-display text-xl font-bold text-ink">
                    Évolution des offres actives sur 12 mois
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {data.trend.current_month} offre{data.trend.current_month > 1 ? 's' : ''} publiée
                    {data.trend.current_month > 1 ? 's' : ''} ce mois-ci, contre {data.trend.previous_month}{' '}
                    le mois précédent.
                  </p>
                </div>
                {data.trend.current_month >= data.trend.previous_month ? (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent">
                    <TrendingUp className="h-4 w-4" />
                    {data.trend.previous_month === 0
                      ? 'Premier mois de comparaison'
                      : `+${data.trend.current_month - data.trend.previous_month} sur un mois`}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted">
                    <TrendingDown className="h-4 w-4" />
                    {data.trend.current_month - data.trend.previous_month} sur un mois
                  </span>
                )}
              </div>

              <div className="mt-6 flex h-48 items-end gap-1.5 sm:gap-2">
                {data.monthly.map((month) => {
                  const height =
                    month.count === 0 ? 2 : Math.max(6, Math.round((month.count / maxMonthly) * 100))
                  return (
                    <div
                      key={month.month}
                      className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                      title={`${month.label} : ${month.count} offre${month.count > 1 ? 's' : ''}`}
                    >
                      <span className="text-[11px] font-semibold text-ink-soft opacity-0 transition group-hover:opacity-100">
                        {month.count}
                      </span>
                      <div
                        className="w-full rounded-t bg-accent/75 transition group-hover:bg-accent"
                        style={{ height: `${height}%` }}
                      />
                      <span className="text-[10px] leading-none text-muted">{month.label}</span>
                    </div>
                  )
                })}
              </div>
            </section>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="card p-6">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-lg font-bold text-ink">Secteurs qui recrutent</h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Part des offres actives · au moins {thresholdLists} offres par secteur
                </p>
                <RankBars
                  rows={data.sectors}
                  emptyText={`Pas encore assez d’offres actives (minimum ${thresholdLists} par secteur) pour publier un classement fiable.`}
                />
              </section>

              <section className="card p-6">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-lg font-bold text-ink">Villes qui embauchent</h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Part des offres actives · au moins {thresholdLists} offres par ville
                </p>
                <RankBars
                  rows={data.cities}
                  emptyText={`Pas encore assez d’offres actives (minimum ${thresholdLists} par ville) pour publier un classement fiable.`}
                  barClass="bg-ink/60"
                />
              </section>

              <section className="card p-6">
                <h2 className="font-display text-lg font-bold text-ink">Types de contrats</h2>
                <p className="mt-1 text-xs text-muted">
                  Répartition des offres actives · au moins {thresholdContracts} offres par type
                </p>
                <RankBars
                  rows={data.contracts}
                  emptyText={`Pas encore assez d’offres actives (minimum ${thresholdContracts} par type de contrat).`}
                  barClass="bg-accent/50"
                />
              </section>

              <section className="card p-6">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-accent" />
                  <h2 className="font-display text-lg font-bold text-ink">Recruteurs les plus actifs</h2>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Nombre d’offres actives publiées · au moins {thresholdLists} offres par entreprise
                </p>
                <RankBars
                  rows={data.top_recruiters}
                  showRank
                  emptyText={`Pas encore assez d’offres actives par entreprise (minimum ${thresholdLists}) pour publier ce classement.`}
                  barClass="bg-ink/40"
                />
              </section>
            </div>

            <p className="mt-5 text-xs text-muted">
              Dernière mise à jour des agrégats : {formatDate(data.generated_at, true)}. Les chiffres
              évoluent avec les offres collectées et expirées.
            </p>

            <section className="card mt-10 flex flex-col justify-between gap-5 bg-surface p-6 sm:flex-row sm:items-center">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                  Baromètre du mois
                </p>
                <h2 className="mt-1.5 font-display text-xl font-bold text-ink">
                  {article ? article.title : 'Baromètre de l’emploi au Togo'}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  {article?.excerpt ??
                    'Chaque mois, un article décrypte les tendances du marché et explique comment lire l’observatoire.'}
                </p>
                {article?.published_at && (
                  <p className="mt-2 text-xs text-muted">
                    Publié le {formatDateShort(article.published_at)}
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                {article && (
                  <Link to={`/conseils/${article.slug}`} className="btn-primary">
                    Lire le baromètre <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
                <Link to="/offres" className="btn-secondary">
                  Voir les offres
                </Link>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  )
}
