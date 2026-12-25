import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { AdminStats } from '../../lib/types'

export function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<AdminStats>('/api/admin/stats')
      .then(setStats)
      .catch(() => setError('Impossible de charger les statistiques.'))
  }, [])

  if (error) return <p className="card p-5 text-sm text-danger">{error}</p>
  if (!stats) return <div className="card h-64 animate-pulse bg-black/[0.02]" />

  const kpis = [
    { label: 'Utilisateurs', value: stats.users_count, to: null },
    { label: 'Offres actives', value: stats.active_jobs_count, to: '/admin/offres' },
    { label: 'Signalements en attente', value: stats.pending_reports_count ?? 0, to: '/admin/signalements' },
    { label: 'Sources', value: stats.sources_count, to: '/admin/sources' },
    { label: 'Articles publiés', value: stats.published_articles_count, to: '/admin/articles' },
    { label: 'Catégories', value: stats.categories_count, to: '/admin/categories' },
  ]

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Vue d’ensemble
          </h1>
          <p className="mt-2 text-sm text-muted">
            Activité récente de la plateforme, des sources et du contenu publié.
          </p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/articles" className="btn-primary !py-2 text-sm">
            Nouvel article
          </Link>
          <Link to="/admin/sources" className="btn-secondary !py-2 text-sm">
            Lancer un scraping
          </Link>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-6">
        {kpis.map((kpi) => {
          const content = (
            <>
              <p className="text-sm text-muted">{kpi.label}</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">{kpi.value}</p>
            </>
          )
          return kpi.to ? (
            <Link key={kpi.label} to={kpi.to} className="kpi transition hover:border-line-strong">
              {content}
            </Link>
          ) : (
            <div key={kpi.label} className="kpi">
              {content}
            </div>
          )
        })}
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="card overflow-hidden lg:col-span-5">
          <div className="border-b border-line p-5">
            <h2 className="font-display text-lg font-bold text-ink">Sources</h2>
            <p className="mt-1 text-sm text-muted">
              {stats.sources.filter((s) => s.is_active).length} source
              {stats.sources.filter((s) => s.is_active).length > 1 ? 's' : ''} active
              {stats.sources.filter((s) => s.is_active).length > 1 ? 's' : ''} sur {stats.sources.length}
            </p>
          </div>
          <ul className="divide-y divide-line">
            {stats.sources.map((source) => (
              <li key={source.id} className="flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{source.name}</p>
                  <p className="mt-0.5 text-xs text-muted">
                    {source.scraper_type} · {source.job_listings_count ?? 0} offres
                  </p>
                </div>
                <span className={`text-xs font-medium ${source.is_active ? 'text-success' : 'text-muted'}`}>
                  {source.is_active ? 'Active' : 'Inactive'}
                </span>
              </li>
            ))}
            {stats.sources.length === 0 && (
              <li className="p-5 text-sm text-muted">Aucune source configurée.</li>
            )}
          </ul>
        </section>

        <section className="card overflow-hidden lg:col-span-7">
          <div className="border-b border-line p-5">
            <h2 className="font-display text-lg font-bold text-ink">Derniers scrapings</h2>
            <p className="mt-1 text-sm text-muted">Journal des exécutions récentes.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Source</th>
                  <th className="px-3 py-3 font-semibold">Statut</th>
                  <th className="px-3 py-3 font-semibold">Trouvées</th>
                  <th className="px-3 py-3 font-semibold">Ajoutées</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {stats.logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-3 font-medium text-ink">{log.source?.name || '—'}</td>
                    <td className={`px-3 py-3 font-medium ${log.status === 'success' ? 'text-success' : 'text-danger'}`}>
                      {log.status === 'success' ? 'Réussi' : 'Échec'}
                    </td>
                    <td className="px-3 py-3 text-ink-soft">{log.items_found}</td>
                    <td className="px-3 py-3 text-ink-soft">{log.items_created}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
                      {formatDate(log.executed_at, true)}
                    </td>
                  </tr>
                ))}
                {stats.logs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-6 text-sm text-muted">
                      Aucun scraping enregistré pour le moment.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  )
}
