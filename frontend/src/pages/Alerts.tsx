import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, Bell, BellOff, ExternalLink, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { applySeo } from '../lib/seo'
import { formatDate } from '../lib/format'
import type { SavedSearch, SavedSearchFrequency } from '../lib/types'

function criteriaUrl(search: SavedSearch): string {
  const params = new URLSearchParams()
  if (search.q) params.set('q', search.q)
  if (search.job_type) params.set('job_type', search.job_type)
  if (search.location) params.set('location', search.location)
  if (search.category) params.set('category', search.category)
  const query = params.toString()
  return query ? `/offres?${query}` : '/offres'
}

export function AlertsContent({ embedded = false }: { embedded?: boolean }) {
  const { user, loading } = useAuth()
  const [searches, setSearches] = useState<SavedSearch[]>([])
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [labels, setLabels] = useState<Record<number, string>>({})

  useEffect(() => {
    if (!embedded) applySeo({ title: 'Mes alertes emploi — Kekeli Emploi' })
  }, [embedded])

  const load = useCallback(() => {
    setFetching(true)
    setError(null)
    api<{ searches: SavedSearch[] }>('/api/saved-searches')
      .then((res) => {
        setSearches(res.searches ?? [])
        setLabels(Object.fromEntries((res.searches ?? []).map((s) => [s.id, s.label])))
      })
      .catch(() => setError('Impossible de charger vos alertes.'))
      .finally(() => setFetching(false))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  if (loading) {
    return <div className="container-page py-16 text-sm text-muted">Chargement…</div>
  }

  if (!user) return <Navigate to="/connexion" replace />

  const updateSearch = async (search: SavedSearch, patch: Record<string, unknown>, successMessage?: string) => {
    setBusyId(search.id)
    setError(null)
    setMessage(null)
    try {
      const res = await api<{ saved_search: SavedSearch }>(`/api/saved-searches/${search.id}`, {
        method: 'PATCH',
        body: patch,
      })
      setSearches((prev) => prev.map((item) => (item.id === search.id ? res.saved_search : item)))
      setLabels((prev) => ({ ...prev, [search.id]: res.saved_search.label }))
      if (successMessage) setMessage(successMessage)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mise à jour impossible.')
      setLabels((prev) => ({ ...prev, [search.id]: search.label }))
    } finally {
      setBusyId(null)
    }
  }

  const deleteSearch = async (search: SavedSearch) => {
    if (!window.confirm(`Supprimer l’alerte « ${search.label} » ?`)) return
    setBusyId(search.id)
    setError(null)
    setMessage(null)
    try {
      await api(`/api/saved-searches/${search.id}`, { method: 'DELETE' })
      setSearches((prev) => prev.filter((item) => item.id !== search.id))
      setMessage('Alerte supprimée.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className={embedded ? '' : 'container-page py-10 sm:py-14'}>
      {!embedded && (
        <Link to="/profil?tab=alertes" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Mon espace
        </Link>
      )}

      <div className={`${embedded ? '' : 'mt-6 '}flex flex-col justify-between gap-4 sm:flex-row sm:items-end`}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Recherches sauvegardées</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">Mes alertes emploi</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Les nouvelles offres correspondant à vos recherches vous sont envoyées par e-mail à{' '}
            <span className="font-medium text-ink-soft">{user.email}</span>, selon la fréquence choisie.
          </p>
        </div>
        <Link to="/offres" className="btn-primary shrink-0">
          Créer une alerte depuis les offres
        </Link>
      </div>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <div className="mt-8 space-y-4">
        {fetching && <div className="card h-40 animate-pulse bg-black/[0.02]" />}

        {!fetching && searches.length === 0 && (
          <div className="card p-8 text-center">
            <Bell className="mx-auto h-6 w-6 text-muted" />
            <h2 className="mt-3 font-display text-lg font-bold text-ink">Aucune alerte enregistrée</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              Faites une recherche dans les offres, puis cliquez sur « Créer une alerte pour cette
              recherche ». Vous recevrez les nouvelles offres sans avoir à revenir chaque jour.
            </p>
            <Link to="/offres" className="btn-primary mt-5">
              Rechercher une offre
            </Link>
          </div>
        )}

        {!fetching &&
          searches.map((search) => {
            const busy = busyId === search.id
            const labelDraft = labels[search.id] ?? search.label
            const labelDirty = labelDraft.trim() !== search.label && labelDraft.trim() !== ''
            return (
              <article key={search.id} className={`card p-5 ${!search.is_active ? 'opacity-75' : ''}`}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {search.is_active ? 'Alerte active' : 'Alerte en pause'} ·{' '}
                      {search.frequency === 'weekly' ? 'Hebdomadaire' : 'Quotidienne'}
                    </p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                      <input
                        type="text"
                        value={labelDraft}
                        disabled={busy}
                        onChange={(e) => setLabels((prev) => ({ ...prev, [search.id]: e.target.value }))}
                        className="input max-w-md font-semibold"
                        aria-label="Nom de l’alerte"
                      />
                      {labelDirty && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void updateSearch(search, { label: labelDraft.trim() }, 'Nom de l’alerte mis à jour.')
                          }
                          className="btn-secondary !py-1.5 text-xs"
                        >
                          Renommer
                        </button>
                      )}
                    </div>
                    <p className="mt-2 text-sm text-ink-soft">{search.criteria_summary}</p>
                    <p className="mt-1 text-xs text-muted">
                      {typeof search.matches_count === 'number'
                        ? `${search.matches_count} offre${search.matches_count > 1 ? 's' : ''} correspond${search.matches_count > 1 ? 'ent' : ''} actuellement`
                        : 'Correspondances calculées à l’envoi'}
                      {search.last_alerted_at
                        ? ` · Dernière alerte le ${formatDate(search.last_alerted_at, true)}`
                        : ' · Aucune alerte envoyée pour le moment'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void deleteSearch(search)}
                    className="btn-ghost shrink-0 !px-2 !py-1 text-xs text-muted hover:text-danger"
                    aria-label="Supprimer cette alerte"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-line pt-4">
                  <div>
                    <label htmlFor={`freq-${search.id}`} className="label">
                      Fréquence
                    </label>
                    <select
                      id={`freq-${search.id}`}
                      value={search.frequency}
                      disabled={busy}
                      onChange={(e) =>
                        void updateSearch(
                          search,
                          { frequency: e.target.value as SavedSearchFrequency },
                          'Fréquence mise à jour.'
                        )
                      }
                      className="input !w-auto"
                    >
                      <option value="daily">Quotidienne</option>
                      <option value="weekly">Hebdomadaire</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void updateSearch(
                        search,
                        { is_active: !search.is_active },
                        search.is_active ? 'Alerte mise en pause.' : 'Alerte réactivée.'
                      )
                    }
                    className="btn-secondary !py-2 text-sm"
                  >
                    {search.is_active ? (
                      <>
                        <BellOff className="h-4 w-4" /> Mettre en pause
                      </>
                    ) : (
                      <>
                        <Bell className="h-4 w-4" /> Réactiver
                      </>
                    )}
                  </button>
                  <Link
                    to={criteriaUrl(search)}
                    className="inline-flex items-center gap-1.5 pb-2 text-sm font-medium text-accent hover:underline"
                  >
                    Voir les offres correspondantes <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            )
          })}
      </div>
    </div>
  )
}

export function Alerts() {
  return <AlertsContent />
}
