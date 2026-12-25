import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import { formatDateShort } from '../../lib/format'
import type { JobListing, Pagination as PaginationType } from '../../lib/types'

export function AdminJobs() {
  const [jobs, setJobs] = useState<JobListing[]>([])
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [q, setQ] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [status, setStatus] = useState('')
  const [verification, setVerification] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (status) params.set('status', status)
    if (verification) params.set('verification', verification)
    params.set('page', String(page))

    api<{ jobs: PaginationType<JobListing> }>(`/api/admin/jobs?${params.toString()}`)
      .then((res) => {
        setJobs(res.jobs.data ?? [])
        setLastPage(res.jobs.last_page)
        setTotal(res.jobs.total)
      })
      .catch(() => setError('Impossible de charger les offres.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [page, q, status, verification])

  const updateVerification = async (job: JobListing, nextStatus: 'unverified' | 'verified' | 'suspect') => {
    setError(null)
    try {
      await api(`/api/admin/jobs/${job.id}/verification`, {
        method: 'PATCH',
        body: { verification_status: nextStatus },
      })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.')
    }
  }

  const updateStatus = async (job: JobListing, nextStatus: 'active' | 'expired') => {
    setError(null)
    try {
      await api(`/api/admin/jobs/${job.id}/status`, {
        method: 'PATCH',
        body: { status: nextStatus },
      })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.')
    }
  }

  const remove = async (job: JobListing) => {
    if (!window.confirm(`Supprimer définitivement l’offre « ${job.title} » ?`)) return
    setError(null)
    try {
      await api(`/api/admin/jobs/${job.id}`, { method: 'DELETE' })
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de la suppression.')
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Offres</h1>
      <p className="mt-2 text-sm text-muted">
        {total} offre{total > 1 ? 's' : ''} au total. Modérez le statut ou supprimez une annonce.
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          setQ(searchInput.trim())
        }}
        className="card mt-6 flex flex-col gap-3 p-4 sm:flex-row"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Rechercher par titre ou entreprise…"
          className="input flex-1"
        />
        <select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value)
            setPage(1)
          }}
          className="input sm:w-44"
        >
          <option value="">Tous les statuts</option>
          <option value="active">Active</option>
          <option value="expired">Expirée</option>
        </select>
        <select
          value={verification}
          onChange={(e) => {
            setVerification(e.target.value)
            setPage(1)
          }}
          className="input sm:w-48"
          aria-label="Statut de vérification"
        >
          <option value="">Toutes vérifications</option>
          <option value="verified">Vérifiées</option>
          <option value="unverified">Non vérifiées</option>
          <option value="suspect">Suspectes</option>
        </select>
        <button type="submit" className="btn-primary">
          Rechercher
        </button>
      </form>

      {error && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <div className="card mt-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-5 py-3 font-semibold">Offre</th>
                <th className="px-3 py-3 font-semibold">Contrat</th>
                <th className="px-3 py-3 font-semibold">Source</th>
                <th className="px-3 py-3 font-semibold">Publiée le</th>
                <th className="px-3 py-3 font-semibold">Statut</th>
                <th className="px-3 py-3 font-semibold">Vérification</th>
                <th className="px-5 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {!loading && jobs.map((job) => (
                <tr key={job.id}>
                  <td className="px-5 py-3">
                    <p className="font-semibold text-ink">{job.title}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      {job.company || 'Entreprise confidentielle'} · {job.location || 'Togo'}
                      {(job.reports_count ?? 0) > 0 ? ` · ${job.reports_count} signalement${(job.reports_count ?? 0) > 1 ? 's' : ''}` : ''}
                    </p>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-ink-soft">{job.job_type}</td>
                  <td className="px-3 py-3 text-xs text-muted">{job.source?.name || '—'}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-xs text-muted">
                    {formatDateShort(job.published_at)}
                  </td>
                  <td className={`px-3 py-3 text-xs font-semibold ${job.status === 'active' ? 'text-success' : 'text-muted'}`}>
                    {job.status === 'active' ? 'Active' : 'Expirée'}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">
                    <p
                      className={`text-xs font-semibold ${
                        job.verification_status === 'verified'
                          ? 'text-accent'
                          : job.verification_status === 'suspect'
                            ? 'text-danger'
                            : 'text-muted'
                      }`}
                    >
                      {(job.verification_status ?? 'unverified') === 'verified'
                        ? 'Vérifiée'
                        : job.verification_status === 'suspect'
                          ? 'Suspecte'
                          : 'Non vérifiée'}
                    </p>
                    <div className="mt-1 flex gap-2 text-[11px] font-medium">
                      {job.verification_status !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => void updateVerification(job, 'verified')}
                          className="text-accent hover:underline"
                        >
                          Vérifier
                        </button>
                      )}
                      {job.verification_status === 'verified' && (
                        <button
                          type="button"
                          onClick={() => void updateVerification(job, 'unverified')}
                          className="text-muted hover:underline"
                        >
                          Retirer
                        </button>
                      )}
                      {job.verification_status !== 'suspect' && (
                        <button
                          type="button"
                          onClick={() => void updateVerification(job, 'suspect')}
                          className="text-danger hover:underline"
                        >
                          Suspecte
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-5 py-3 text-right">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => void updateStatus(job, job.status === 'active' ? 'expired' : 'active')}
                        className="btn-secondary !px-2.5 !py-1.5 text-xs"
                      >
                        {job.status === 'active' ? 'Expirer' : 'Réactiver'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void remove(job)}
                        className="btn-ghost !px-2 !py-1.5 text-xs text-danger hover:bg-danger/5 hover:text-danger"
                      >
                        Supprimer
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-muted">
                    Chargement…
                  </td>
                </tr>
              )}
              {!loading && jobs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-muted">
                    Aucune offre trouvée.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {lastPage > 1 && (
        <div className="mt-5 flex items-center justify-end gap-3 text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="btn-secondary !py-1.5 text-xs"
          >
            Précédent
          </button>
          <span className="text-muted">
            Page {page} / {lastPage}
          </span>
          <button
            type="button"
            disabled={page >= lastPage}
            onClick={() => setPage((p) => p + 1)}
            className="btn-secondary !py-1.5 text-xs"
          >
            Suivant
          </button>
        </div>
      )}
    </div>
  )
}
