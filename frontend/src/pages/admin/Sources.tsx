import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { AdminStats, Source } from '../../lib/types'

export function AdminSources() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [scraperType, setScraperType] = useState('rss')
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)

  const load = () => {
    api<AdminStats>('/api/admin/stats')
      .then(setStats)
      .catch(() => setError('Impossible de charger les sources.'))
  }

  useEffect(load, [])

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage(null)
    setError(null)
    try {
      await api('/api/admin/sources', {
        method: 'POST',
        body: { name, base_url: baseUrl, scraper_type: scraperType, is_active: true },
      })
      setName('')
      setBaseUrl('')
      setMessage('Source ajoutée.')
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’ajout.')
    }
  }

  const runAction = async (id: number, action: () => Promise<unknown>) => {
    setBusyId(id)
    setMessage(null)
    setError(null)
    try {
      await action()
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action impossible.')
    } finally {
      setBusyId(null)
    }
  }

  const toggle = (source: Source) =>
    runAction(source.id, () =>
      api(`/api/admin/sources/${source.id}/toggle`, { method: 'PATCH' })
    )

  const remove = (source: Source) => {
    if (!window.confirm(`Supprimer la source « ${source.name} » et ses offres ?`)) return
    void runAction(source.id, () =>
      api(`/api/admin/sources/${source.id}`, { method: 'DELETE' })
    )
  }

  const scrape = async (source: Source) => {
    setBusyId(source.id)
    setMessage(null)
    setError(null)
    try {
      const res = await api<{
        log: { status: string; items_found: number; items_created: number; error_message: string | null }
      }>(`/api/admin/sources/${source.id}/scrape`, { method: 'POST' })
      if (res.log.status === 'success') {
        setMessage(
          `Scraping de « ${source.name} » terminé : ${res.log.items_found} offre(s) trouvée(s), ${res.log.items_created} ajoutée(s).`
        )
      } else {
        setError(`Échec du scraping de « ${source.name} » : ${res.log.error_message || 'erreur inconnue'}`)
      }
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scraping impossible.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Sources & scraping
      </h1>
      <p className="mt-2 text-sm text-muted">
        Gérez les flux agrégés et déclenchez une collecte manuelle.
      </p>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <form onSubmit={addSource} className="card mt-6 grid grid-cols-1 gap-3 p-5 sm:grid-cols-12">
        <div className="sm:col-span-4">
          <label htmlFor="source-name" className="label">
            Nom
          </label>
          <input
            id="source-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
            placeholder="EmploiTogo"
          />
        </div>
        <div className="sm:col-span-5">
          <label htmlFor="source-url" className="label">
            URL source
          </label>
          <input
            id="source-url"
            type="url"
            required
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            className="input"
            placeholder="https://exemple.tg/feed/"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="source-type" className="label">
            Type
          </label>
          <select
            id="source-type"
            value={scraperType}
            onChange={(e) => setScraperType(e.target.value)}
            className="input"
          >
            <option value="rss">RSS</option>
            <option value="html">HTML</option>
            <option value="emploi_tg">Emploi.tg</option>
            <option value="opportunite_emplois">Opportunité Emplois</option>
            <option value="freya_connect">Freya Connect</option>
            <option value="jaxe_talents">JAXE Talents</option>
            <option value="afrique_emplois">Afrique Emplois</option>
            <option value="mock">Démo</option>
          </select>
        </div>
        <div className="flex items-end sm:col-span-1">
          <button type="submit" className="btn-primary w-full !px-3">
            Ajouter
          </button>
        </div>
      </form>

      <div className="card mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Source</th>
                <th className="px-3 py-3 font-semibold">Type</th>
                <th className="px-3 py-3 font-semibold">Offres</th>
                <th className="px-3 py-3 font-semibold">Dernier scraping</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stats?.sources.map((source) => (
                <tr key={source.id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-ink">{source.name}</p>
                    <p className="mt-0.5 max-w-xs truncate text-xs text-muted">{source.base_url}</p>
                  </td>
                  <td className="px-3 py-3 uppercase text-ink-soft">{source.scraper_type}</td>
                  <td className="px-3 py-3 text-ink-soft">{source.job_listings_count ?? 0}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                    {source.last_scraped_at ? formatDate(source.last_scraped_at, true) : 'Jamais'}
                  </td>
                  <td className={`px-3 py-3 text-xs font-semibold ${source.is_active ? 'text-success' : 'text-muted'}`}>
                    {source.is_active ? 'Active' : 'Inactive'}
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === source.id}
                        onClick={() => void scrape(source)}
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        {busyId === source.id ? '…' : 'Scraper'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === source.id}
                        onClick={() => void toggle(source)}
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        {source.is_active ? 'Désactiver' : 'Activer'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === source.id}
                        onClick={() => remove(source)}
                        className="btn-ghost !px-2 !py-1.5 text-xs text-danger hover:bg-danger/5 hover:text-danger"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {stats && stats.sources.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-sm text-muted">
                    Aucune source pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card mt-6 overflow-hidden">
        <div className="border-b border-line p-5">
          <h2 className="font-display text-lg font-bold text-ink">Historique des scrapings</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-3 py-3 font-semibold">Source</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-3 py-3 font-semibold">Trouvées</th>
                <th className="px-3 py-3 font-semibold">Ajoutées</th>
                <th className="px-5 py-3 font-semibold">Erreur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {stats?.logs.map((log) => (
                <tr key={log.id}>
                  <td className="whitespace-nowrap px-5 py-3 text-xs text-muted">
                    {formatDate(log.executed_at, true)}
                  </td>
                  <td className="px-3 py-3 font-medium text-ink">{log.source?.name || '—'}</td>
                  <td className={`px-3 py-3 text-xs font-semibold ${log.status === 'success' ? 'text-success' : 'text-danger'}`}>
                    {log.status === 'success' ? 'Réussi' : 'Échec'}
                  </td>
                  <td className="px-3 py-3 text-ink-soft">{log.items_found}</td>
                  <td className="px-3 py-3 text-ink-soft">{log.items_created}</td>
                  <td className="max-w-xs truncate px-5 py-3 text-xs text-muted">{log.error_message || '—'}</td>
                </tr>
              ))}
              {stats && stats.logs.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-6 text-sm text-muted">
                    Aucun log pour le moment.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
