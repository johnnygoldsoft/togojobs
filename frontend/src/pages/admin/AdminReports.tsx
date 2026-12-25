import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../lib/api'
import { formatDate } from '../../lib/format'
import type { JobReport, Pagination as PaginationType } from '../../lib/types'

const reasonLabels: Record<string, string> = {
  frais_dossier: 'Frais de dossier demandés',
  fausse_entreprise: 'Fausse entreprise / faux recruteur',
  arnaque: 'Arnaque ou tentative d’escroquerie',
  spam: 'Spam ou annonce sans rapport',
  autre: 'Autre',
}

const statusLabels: Record<string, string> = {
  pending: 'En attente',
  confirmed: 'Confirmé',
  dismissed: 'Classé sans suite',
}

const verificationLabels: Record<string, string> = {
  unverified: 'Non vérifiée',
  verified: 'Vérifiée',
  suspect: 'Suspecte',
}

const TABS: { value: string; label: string; countKey: 'pending' | 'confirmed' | 'dismissed' | null }[] = [
  { value: 'pending', label: 'En attente', countKey: 'pending' },
  { value: 'confirmed', label: 'Confirmés', countKey: 'confirmed' },
  { value: 'dismissed', label: 'Classés', countKey: 'dismissed' },
  { value: '', label: 'Tous', countKey: null },
]

export function AdminReports() {
  const [status, setStatus] = useState('pending')
  const [reports, setReports] = useState<JobReport[]>([])
  const [counts, setCounts] = useState({ pending: 0, confirmed: 0, dismissed: 0 })
  const [notes, setNotes] = useState<Record<number, string>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const load = () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (status) params.set('status', status)
    api<{ reports: PaginationType<JobReport>; counts: typeof counts }>(
      `/api/admin/reports?${params.toString()}`
    )
      .then((res) => {
        setReports(res.reports.data ?? [])
        setCounts(res.counts)
      })
      .catch(() => setError('Impossible de charger les signalements.'))
      .finally(() => setLoading(false))
  }

  useEffect(load, [status])

  const review = async (
    report: JobReport,
    payload: { status: 'pending' | 'confirmed' | 'dismissed'; admin_note?: string | null; job_verification_status?: string | null },
    successMessage: string
  ) => {
    setBusyId(report.id)
    setError(null)
    setMessage(null)
    try {
      await api(`/api/admin/reports/${report.id}`, { method: 'PATCH', body: payload })
      setMessage(successMessage)
      setNotes((prev) => ({ ...prev, [report.id]: '' }))
      load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action impossible.')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
        Signalements
      </h1>
      <p className="mt-2 text-sm text-muted">
        Offres dénoncées par les candidats. Confirmez un signalement pour marquer l’offre comme suspecte,
        ou classez-le après vérification.
      </p>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
        {TABS.map((tab) => (
          <button
            key={tab.value || 'all'}
            type="button"
            onClick={() => setStatus(tab.value)}
            className={`border-b-2 pb-2 text-sm font-medium transition ${
              status === tab.value ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.countKey && <span className="ml-1.5 text-xs text-muted">({counts[tab.countKey]})</span>}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {loading && <div className="card h-40 animate-pulse bg-black/[0.02]" />}

        {!loading && reports.length === 0 && (
          <div className="card p-8 text-center text-sm text-muted">
            Aucun signalement dans cette catégorie.
          </div>
        )}

        {!loading &&
          reports.map((report) => {
            const job = report.job
            const jobVerification = job?.verification_status ?? 'unverified'
            const isBusy = busyId === report.id
            return (
              <article key={report.id} className="card p-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-danger">
                      {reasonLabels[report.reason] || report.reason}
                    </p>
                    <h2 className="mt-1.5 font-display text-lg font-bold leading-snug text-ink">
                      {job ? (
                        <Link to={`/offres/${job.id}`} target="_blank" rel="noopener noreferrer" className="hover:text-accent">
                          {job.title}
                        </Link>
                      ) : (
                        'Offre supprimée'
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {job?.company || 'Entreprise confidentielle'}
                      {job?.source?.name ? ` · ${job.source.name}` : ''}
                      {job?.verification_status ? ` · Offre ${verificationLabels[job.verification_status].toLowerCase()}` : ''}
                    </p>
                  </div>
                  <div className="shrink-0 text-xs text-muted sm:text-right">
                    <p>Signalé le {formatDate(report.created_at, true)}</p>
                    <p className="mt-0.5">
                      {report.user ? `Par ${report.user.name}` : 'Par un visiteur'} · {statusLabels[report.status]}
                    </p>
                  </div>
                </div>

                {report.details && (
                  <p className="mt-3 rounded-lg bg-paper p-3 text-sm leading-6 text-ink-soft">
                    « {report.details} »
                  </p>
                )}

                {report.admin_note && (
                  <p className="mt-3 text-xs text-muted">Note interne : {report.admin_note}</p>
                )}

                {report.status !== 'pending' ? (
                  <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-line pt-4 text-sm">
                    <span className="text-muted">
                      Traité{report.reviewer?.name ? ` par ${report.reviewer.name}` : ''}
                      {report.reviewed_at ? ` le ${formatDate(report.reviewed_at, true)}` : ''}
                      {job ? ` · Offre ${verificationLabels[jobVerification].toLowerCase()}` : ''}
                    </span>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void review(report, { status: 'pending' }, 'Signalement rouvert.')
                      }
                      className="btn-ghost !px-2 !py-1 text-xs"
                    >
                      Réexaminer
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-3 border-t border-line pt-4">
                    <div>
                      <label htmlFor={`note-${report.id}`} className="label">
                        Note interne (optionnel)
                      </label>
                      <input
                        id={`note-${report.id}`}
                        type="text"
                        value={notes[report.id] ?? ''}
                        onChange={(e) => setNotes((prev) => ({ ...prev, [report.id]: e.target.value }))}
                        className="input"
                        placeholder="Ex. : recruteur contacté, demande de frais confirmée."
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void review(
                            report,
                            { status: 'confirmed', admin_note: notes[report.id]?.trim() || null },
                            'Signalement confirmé : l’offre est marquée comme suspecte.'
                          )
                        }
                        className="btn-primary !py-2 text-sm"
                      >
                        Confirmer (offre suspecte)
                      </button>
                      <button
                        type="button"
                        disabled={isBusy || !job}
                        onClick={() =>
                          void review(
                            report,
                            {
                              status: 'dismissed',
                              admin_note: notes[report.id]?.trim() || null,
                              job_verification_status: 'verified',
                            },
                            'Offre marquée comme vérifiée, signalement classé.'
                          )
                        }
                        className="btn-accent !py-2 text-sm"
                      >
                        Offre vérifiée
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void review(
                            report,
                            { status: 'dismissed', admin_note: notes[report.id]?.trim() || null },
                            'Signalement classé sans suite.'
                          )
                        }
                        className="btn-secondary !py-2 text-sm"
                      >
                        Classer sans suite
                      </button>
                    </div>
                  </div>
                )}
              </article>
            )
          })}
      </div>
    </div>
  )
}
