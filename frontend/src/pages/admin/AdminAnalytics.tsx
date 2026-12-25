import { useEffect, useMemo, useState } from 'react'
import { api } from '../../lib/api'
import { formatDateShort } from '../../lib/format'
import type { AnalyticsOverview } from '../../lib/types'

type MetricKey =
  | 'page_views'
  | 'job_clicks'
  | 'applications'
  | 'article_views'
  | 'article_shares'

const metricLabels: Record<MetricKey, string> = {
  page_views: 'Pages vues',
  job_clicks: 'Clics vers les offres',
  applications: 'Candidatures ajoutées',
  article_views: 'Vues d’articles',
  article_shares: 'Partages d’articles',
}

const funnelStages: { key: 'job_views' | 'job_clicks' | 'applications' | 'interviews_or_offers'; label: string }[] = [
  { key: 'job_views', label: 'Vues d’offres' },
  { key: 'job_clicks', label: 'Clics vers la source' },
  { key: 'applications', label: 'Candidatures ajoutées au suivi' },
  { key: 'interviews_or_offers', label: 'Entretiens ou offres' },
]

const applicationStatusOrder: { key: string; label: string }[] = [
  { key: 'to_apply', label: 'À postuler' },
  { key: 'applied', label: 'Candidature envoyée' },
  { key: 'follow_up', label: 'Relance prévue' },
  { key: 'interview', label: 'Entretien' },
  { key: 'offer', label: 'Offre reçue' },
  { key: 'rejected', label: 'Refus' },
  { key: 'no_response', label: 'Sans réponse' },
]

export function AdminAnalytics() {
  const [days, setDays] = useState(30)
  const [metric, setMetric] = useState<MetricKey>('page_views')
  const [data, setData] = useState<AnalyticsOverview | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setData(null)
    api<AnalyticsOverview>(`/api/admin/analytics?days=${days}`)
      .then(setData)
      .catch(() => setError('Impossible de charger les statistiques.'))
  }, [days])

  const maxValue = useMemo(() => {
    if (!data) return 0
    return Math.max(1, ...data.daily.map((d) => d[metric] ?? 0))
  }, [data, metric])

  if (error) return <p className="card p-5 text-sm text-danger">{error}</p>

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Statistiques</h1>
          <p className="mt-2 text-sm text-muted">
            Suivi first-party des vues, recherches, clics vers les offres et partages.
          </p>
        </div>
        <div className="flex gap-1">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={
                days === d
                  ? 'rounded-lg bg-ink px-3 py-1.5 text-sm font-semibold text-white'
                  : 'btn-ghost !py-1.5 text-sm'
              }
            >
              {d} jours
            </button>
          ))}
        </div>
      </div>

      {!data ? (
        <div className="card mt-8 h-64 animate-pulse bg-black/[0.02]" />
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="kpi">
              <p className="text-sm text-muted">Pages vues</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.page_views}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Visiteurs uniques</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.unique_visitors}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Clics vers les offres</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.job_clicks}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Recherches</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.job_searches}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Vues d’articles</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.article_views}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Partages d’articles</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.article_shares}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Vues d’offres</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.job_views}</p>
            </div>
            <div className="kpi">
              <p className="text-sm text-muted">Événements totaux</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{data.totals.events}</p>
            </div>
          </div>

          <section className="card mt-6 p-6">
            <h2 className="font-display text-lg font-bold text-ink">Accompagnement & confiance</h2>
            <p className="mt-1 text-sm text-muted">
              Signalements, alertes, préparation de candidature et observatoire sur les {days} derniers
              jours.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                { label: 'Signalements envoyés', value: data.totals.report_submitted ?? 0 },
                { label: 'Changements de statut', value: data.totals.application_status_changed ?? 0 },
                { label: 'Alertes créées', value: data.totals.saved_search_created ?? 0 },
                { label: 'E-mails d’alerte', value: data.totals.alert_email_sent ?? 0 },
                { label: 'Préparations ouvertes', value: data.totals.preparation_viewed ?? 0 },
                { label: 'Visites observatoire', value: data.totals.observatory_view ?? 0 },
              ].map((item) => (
                <div key={item.label} className="rounded-lg border border-line bg-paper p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">{item.label}</p>
                  <p className="mt-2 font-display text-2xl font-bold text-ink">{item.value}</p>
                </div>
              ))}
            </div>
          </section>

          {data.funnel && (
            <section className="card mt-6 p-6">
              <h2 className="font-display text-lg font-bold text-ink">Entonnoir d’accompagnement</h2>
              <p className="mt-1 text-sm text-muted">
                De la consultation d’une offre jusqu’à l’entretien, sur les {days} derniers jours.
              </p>
              <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {funnelStages.map((stage, index) => {
                  const value = data.funnel?.[stage.key] ?? 0
                  const previous = index > 0 ? (data.funnel?.[funnelStages[index - 1].key] ?? 0) : null
                  const rate = previous && previous > 0 ? Math.round((value / previous) * 100) : null
                  return (
                    <div key={stage.key} className="rounded-lg border border-line bg-paper p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{stage.label}</p>
                      <p className="mt-2 font-display text-2xl font-bold text-ink">{value}</p>
                      {rate !== null && <p className="mt-1 text-xs text-muted">{rate} % de l’étape précédente</p>}
                    </div>
                  )
                })}
              </div>
              {data.application_statuses && (
                <div className="mt-5 border-t border-line pt-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Répartition des candidatures suivies (toutes périodes)
                  </p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
                    {applicationStatusOrder.map((status) => (
                      <span key={status.key} className="text-ink-soft">
                        {status.label} :{' '}
                        <span className="font-semibold text-ink">
                          {data.application_statuses?.all_time?.[status.key as keyof typeof data.application_statuses.all_time] ?? 0}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          <section className="card mt-6 p-6">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Évolution sur {days} jours</h2>
                <p className="mt-1 text-sm text-muted">{metricLabels[metric]}</p>
              </div>
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value as MetricKey)}
                className="input !w-auto"
                aria-label="Indicateur"
              >
                {(Object.keys(metricLabels) as MetricKey[]).map((key) => (
                  <option key={key} value={key}>
                    {metricLabels[key]}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-6 flex h-52 items-end gap-[3px]">
              {data.daily.map((day) => {
                const value = day[metric] ?? 0
                const height = value === 0 ? 2 : Math.max(4, Math.round((value / maxValue) * 100))
                return (
                  <div
                    key={day.date}
                    className="group relative flex h-full flex-1 items-end"
                    title={`${formatDateShort(day.date)} : ${value}`}
                  >
                    <div
                      className="w-full rounded-t-sm bg-accent/75 transition group-hover:bg-accent"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                )
              })}
            </div>
            <div className="mt-2 flex justify-between text-xs text-muted">
              <span>{formatDateShort(data.daily[0]?.date)}</span>
              <span>Max : {maxValue}</span>
              <span>{formatDateShort(data.daily[data.daily.length - 1]?.date)}</span>
            </div>
          </section>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="card overflow-hidden">
              <div className="border-b border-line p-5">
                <h2 className="font-display text-lg font-bold text-ink">Offres les plus consultées</h2>
                <p className="mt-1 text-sm text-muted">Classement par clics sortants sur la période.</p>
              </div>
              <ul className="divide-y divide-line">
                {data.top_jobs.map((job, index) => (
                  <li key={job.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {index + 1}. {job.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {job.company || 'Entreprise confidentielle'}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-ink">{job.clicks} clics</span>
                  </li>
                ))}
                {data.top_jobs.length === 0 && (
                  <li className="p-5 text-sm text-muted">Aucun clic enregistré sur la période.</li>
                )}
              </ul>
            </section>

            <section className="card overflow-hidden">
              <div className="border-b border-line p-5">
                <h2 className="font-display text-lg font-bold text-ink">Articles les plus lus</h2>
                <p className="mt-1 text-sm text-muted">Vues et partages cumulés.</p>
              </div>
              <ul className="divide-y divide-line">
                {data.top_articles.map((article, index) => (
                  <li key={article.id} className="flex items-center justify-between gap-4 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {index + 1}. {article.title}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {article.views_count} vues · {article.shares_count} partages
                      </p>
                    </div>
                    <a
                      href={`/conseils/${article.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 text-xs font-semibold text-accent hover:underline"
                    >
                      Voir
                    </a>
                  </li>
                ))}
                {data.top_articles.length === 0 && (
                  <li className="p-5 text-sm text-muted">Aucun article pour le moment.</li>
                )}
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
