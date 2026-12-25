import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Layers,
  MapPin,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { formatDate, formatDateShort } from '../lib/format'
import { Counter, Reveal, Stagger, StaggerItem } from '../components/motion'
import type { Article, ObservatoryOverview, ObservatoryRankRow, Pagination } from '../lib/types'

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1]

function RankBars({
  rows,
  emptyText,
  barClass = 'bg-gradient-to-r from-accent to-teal',
  showRank = false,
}: {
  rows: ObservatoryRankRow[]
  emptyText: string
  barClass?: string
  showRank?: boolean
}) {
  const reduce = useReducedMotion()

  if (rows.length === 0) {
    return <p className="mt-4 text-sm leading-6 text-muted">{emptyText}</p>
  }
  const max = Math.max(1, ...rows.map((row) => row.count))
  return (
    <ul className="mt-5 space-y-4">
      {rows.map((row, index) => {
        const pct = Math.max(5, Math.round((row.count / max) * 100))
        return (
          <li key={row.label}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-medium text-ink">
                {showRank && <span className="mr-1.5 text-muted">{index + 1}.</span>}
                {row.label}
              </span>
              <span className="shrink-0 text-xs text-muted">
                <span className="font-semibold text-ink">{row.count}</span> offre
                {row.count > 1 ? 's' : ''} · {row.share} %
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink/[0.05]">
              {reduce ? (
                <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
              ) : (
                <motion.div
                  className={`h-full rounded-full ${barClass}`}
                  initial={{ width: 0 }}
                  whileInView={{ width: `${pct}%` }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.8, delay: index * 0.06, ease: EASE }}
                />
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

export function Observatory() {
  const reduceMotion = useReducedMotion()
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

  const kpis = data
    ? [
        {
          label: 'Offres actives',
          value: data.totals.active_jobs,
          hint: 'collectées au Togo',
          icon: Briefcase,
          tone: 'bg-accent-soft text-accent',
        },
        {
          label: 'Vérifiées par l’équipe',
          value: data.totals.verified_jobs,
          hint: 'contrôlées avant publication',
          icon: ShieldCheck,
          tone: 'bg-accent-soft text-accent',
        },
        {
          label: 'Nouvelles (7 jours)',
          value: data.totals.new_this_week,
          hint: 'fraîcheur des annonces',
          icon: Sparkles,
          tone: 'bg-gold-soft text-gold',
        },
        {
          label: 'Entreprises',
          value: data.totals.companies,
          hint: 'recruteurs représentés',
          icon: Building2,
          tone: 'bg-accent-soft text-accent',
        },
        {
          label: 'Villes',
          value: data.totals.cities,
          hint: 'Lomé et régions',
          icon: MapPin,
          tone: 'bg-accent-soft text-teal',
        },
        {
          label: 'Secteurs',
          value: data.totals.sectors,
          hint: 'domaines d’activité',
          icon: Layers,
          tone: 'bg-gold-soft text-gold',
        },
      ]
    : []

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-hero-mesh">
        <div className="pointer-events-none absolute inset-0 bg-grid-ink opacity-70" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
          <p className="eyebrow">
            <BarChart3 className="h-3.5 w-3.5" /> Observatoire
          </p>
          <div className="mt-3 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1]">
                Le marché de l’emploi au Togo,{' '}
                <span className="font-serif text-[1.08em] font-normal italic text-gradient">en chiffres</span>
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
                Une photographie mensuelle des offres d’emploi et de stages actives collectées sur la
                plateforme : secteurs, villes, contrats et recruteurs. Les agrégats sont anonymisés et
                n’affichent que les catégories suffisamment représentées.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs text-muted">
              <span className="chip">
                <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Données publiques
              </span>
              <span className="chip">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Seuils minimaux
              </span>
            </div>
          </div>

          {data && (
            <Stagger className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {kpis.map((kpi) => (
                <StaggerItem key={kpi.label} className="h-full">
                  <div className="kpi h-full !p-4 sm:!p-5">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${kpi.tone}`}
                    >
                      <kpi.icon className="h-4 w-4" />
                    </span>
                    <p className="mt-3 text-[11px] font-bold uppercase tracking-[0.13em] text-muted">
                      {kpi.label}
                    </p>
                    <p className="mt-1 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                      <Counter value={kpi.value} />
                    </p>
                    <p className="mt-1 text-[11px] leading-4 text-muted">{kpi.hint}</p>
                  </div>
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      </section>

      <div className="container-page py-10 sm:py-14">
        {loading && (
          <div className="space-y-6">
            <div className="skeleton h-72" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton h-64" />
              ))}
            </div>
          </div>
        )}

        {error && <p className="card p-5 text-sm text-danger">{error}</p>}

        {data && (
          <>
            <Reveal className="relative overflow-hidden rounded-3xl bg-night-mesh p-6 text-white sm:p-8">
              <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div
                  className="aurora-blob -right-16 -top-24 h-72 w-72"
                  style={{ background: 'radial-gradient(circle, rgba(240,183,63,0.38), transparent 65%)' }}
                />
                <div
                  className="aurora-blob -bottom-24 left-10 h-72 w-72"
                  style={{
                    background: 'radial-gradient(circle, rgba(14,156,138,0.55), transparent 65%)',
                    animationDelay: '-6s',
                  }}
                />
                <div className="absolute inset-0 bg-grid" />
              </div>

              <div className="relative">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <p className="eyebrow-light">
                      <TrendingUp className="h-3.5 w-3.5" /> Tendance du mois
                    </p>
                    <h2 className="mt-2 font-display text-xl font-bold tracking-tight sm:text-2xl">
                      Évolution des offres publiées sur 12 mois
                    </h2>
                    <p className="mt-1.5 text-sm text-white/60">
                      {data.trend.current_month} offre{data.trend.current_month > 1 ? 's' : ''} publiée
                      {data.trend.current_month > 1 ? 's' : ''} ce mois-ci, contre {data.trend.previous_month}{' '}
                      le mois précédent.
                    </p>
                  </div>
                  {data.trend.current_month >= data.trend.previous_month ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-3.5 py-1.5 text-sm font-semibold text-lime">
                      <TrendingUp className="h-4 w-4" />
                      {data.trend.previous_month === 0
                        ? 'Premier mois de comparaison'
                        : `+${data.trend.current_month - data.trend.previous_month} sur un mois`}
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm font-semibold text-white/75">
                      <TrendingDown className="h-4 w-4" />
                      {data.trend.current_month - data.trend.previous_month} sur un mois
                    </span>
                  )}
                </div>

                <div className="mt-7 flex h-48 items-end gap-1.5 sm:gap-2.5">
                  {data.monthly.map((month, index) => {
                    const height =
                      month.count === 0 ? 2 : Math.max(6, Math.round((month.count / maxMonthly) * 100))
                    return (
                      <div
                        key={month.month}
                        className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
                        title={`${month.label} : ${month.count} offre${month.count > 1 ? 's' : ''}`}
                      >
                        <span className="text-[11px] font-semibold text-lime opacity-0 transition group-hover:opacity-100">
                          {month.count}
                        </span>
                        <div className="flex w-full flex-1 items-end justify-center">
                          <motion.div
                            className="w-full max-w-[40px] rounded-t-md bg-gradient-to-t from-teal via-teal to-lime transition-colors group-hover:from-gold group-hover:via-gold group-hover:to-gold-bright"
                            style={{
                              height: `${height}%`,
                              transformOrigin: 'bottom',
                            }}
                            initial={reduceMotion ? false : { scaleY: 0 }}
                            whileInView={{ scaleY: 1 }}
                            viewport={{ once: true, amount: 0.3 }}
                            transition={{ duration: 0.7, delay: index * 0.045, ease: EASE }}
                          />
                        </div>
                        <span className="text-[10px] leading-none text-white/50">{month.label}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            </Reveal>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Reveal className="h-full">
                <section className="card h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <BarChart3 className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">Secteurs qui recrutent</h2>
                      <p className="text-xs text-muted">
                        Part des offres actives · au moins {thresholdLists} offres par secteur
                      </p>
                    </div>
                  </div>
                  <RankBars
                    rows={data.sectors}
                    emptyText={`Pas encore assez d’offres actives (minimum ${thresholdLists} par secteur) pour publier un classement fiable.`}
                  />
                </section>
              </Reveal>

              <Reveal className="h-full" delay={0.05}>
                <section className="card h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-teal">
                      <MapPin className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">Villes qui embauchent</h2>
                      <p className="text-xs text-muted">
                        Part des offres actives · au moins {thresholdLists} offres par ville
                      </p>
                    </div>
                  </div>
                  <RankBars
                    rows={data.cities}
                    emptyText={`Pas encore assez d’offres actives (minimum ${thresholdLists} par ville) pour publier un classement fiable.`}
                    barClass="bg-gradient-to-r from-ink to-teal"
                  />
                </section>
              </Reveal>

              <Reveal className="h-full" delay={0.05}>
                <section className="card h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-gold">
                      <Layers className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">Types de contrats</h2>
                      <p className="text-xs text-muted">
                        Répartition des offres actives · au moins {thresholdContracts} offres par type
                      </p>
                    </div>
                  </div>
                  <RankBars
                    rows={data.contracts}
                    emptyText={`Pas encore assez d’offres actives (minimum ${thresholdContracts} par type de contrat).`}
                    barClass="bg-gradient-to-r from-gold to-gold-bright"
                  />
                </section>
              </Reveal>

              <Reveal className="h-full" delay={0.1}>
                <section className="card h-full p-6">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <Building2 className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">
                        Recruteurs les plus actifs
                      </h2>
                      <p className="text-xs text-muted">
                        Offres actives publiées · au moins {thresholdLists} offres par entreprise
                      </p>
                    </div>
                  </div>
                  <RankBars
                    rows={data.top_recruiters}
                    showRank
                    emptyText={`Pas encore assez d’offres actives par entreprise (minimum ${thresholdLists}) pour publier ce classement.`}
                    barClass="bg-gradient-to-r from-ink/75 to-ink/35"
                  />
                </section>
              </Reveal>
            </div>

            <Reveal className="mt-6 flex flex-col gap-2 rounded-2xl border border-line bg-surface/70 p-5 text-xs leading-5 text-muted sm:flex-row sm:items-center sm:justify-between">
              <span>
                Dernière mise à jour des agrégats : {formatDate(data.generated_at, true)}. Les chiffres
                évoluent avec les offres collectées et expirées.
              </span>
              <span className="shrink-0">
                Seuils : {thresholdLists} offres minimum par liste · {thresholdContracts} par contrat.
              </span>
            </Reveal>

            <Reveal className="mt-10">
              <section className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-br from-accent-soft via-surface to-gold-soft/60 p-6 sm:p-8">
                <div
                  className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-gold/15 blur-3xl"
                  aria-hidden="true"
                />
                <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                  <div className="max-w-2xl">
                    <p className="eyebrow">
                      <Sparkles className="h-3.5 w-3.5" /> Baromètre du mois
                    </p>
                    <h2 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
                      {article ? article.title : 'Baromètre de l’emploi au Togo'}
                    </h2>
                    <p className="mt-2 text-sm leading-6 text-ink-soft">
                      {article?.excerpt ??
                        'Chaque mois, un article décrypte les tendances du marché et explique comment lire l’observatoire.'}
                    </p>
                    {article?.published_at && (
                      <p className="mt-3 text-xs text-muted">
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
                </div>
              </section>
            </Reveal>
          </>
        )}
      </div>
    </div>
  )
}
