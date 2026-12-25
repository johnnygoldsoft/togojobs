import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, CalendarClock, ExternalLink, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { applySeo } from '../lib/seo'
import { formatDate } from '../lib/format'
import {
  APPLICATION_STATUSES,
  type ApplicationStatus,
  type ApplicationSummary,
  type JobApplication,
  type JobListing,
} from '../lib/types'

const ACTIVE_STATUSES: ApplicationStatus[] = ['to_apply', 'applied', 'follow_up', 'interview']

const statusLabels: Record<ApplicationStatus, string> = Object.fromEntries(
  APPLICATION_STATUSES.map((s) => [s.value, s.label])
) as Record<ApplicationStatus, string>

function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return ''
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

function isDue(application: JobApplication): boolean {
  if (!application.next_follow_up_at) return false
  if (!ACTIVE_STATUSES.includes(application.status)) return false
  const d = new Date(application.next_follow_up_at)
  if (Number.isNaN(d.getTime())) return false
  const endOfToday = new Date()
  endOfToday.setHours(23, 59, 59, 999)
  return d.getTime() <= endOfToday.getTime()
}

type ApplicationResponse = {
  applications: JobApplication[]
  summary: ApplicationSummary
}

export function ApplicationsContent({ embedded = false }: { embedded?: boolean }) {
  const { user, loading } = useAuth()

  const [applications, setApplications] = useState<JobApplication[]>([])
  const [summary, setSummary] = useState<ApplicationSummary | null>(null)
  const [filter, setFilter] = useState<'all' | ApplicationStatus>('all')
  const [fetching, setFetching] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const [showForm, setShowForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    source_name: '',
    source_url: '',
    status: 'to_apply' as ApplicationStatus,
    applied_at: '',
    next_follow_up_at: '',
    notes: '',
  })
  const [notesDrafts, setNotesDrafts] = useState<Record<number, string>>({})
  const [busyId, setBusyId] = useState<number | null>(null)

  useEffect(() => {
    if (!embedded) applySeo({ title: 'Mes candidatures — Kekeli Emploi' })
  }, [embedded])

  const load = useCallback(() => {
    setFetching(true)
    setError(null)
    api<ApplicationResponse>('/api/applications')
      .then((res) => {
        setApplications(res.applications ?? [])
        setSummary(res.summary)
        setNotesDrafts(
          Object.fromEntries((res.applications ?? []).map((app) => [app.id, app.notes ?? '']))
        )
      })
      .catch(() => setError('Impossible de charger vos candidatures.'))
      .finally(() => setFetching(false))
  }, [])

  useEffect(() => {
    if (user) load()
  }, [user, load])

  const filtered = useMemo(
    () => (filter === 'all' ? applications : applications.filter((a) => a.status === filter)),
    [applications, filter]
  )

  if (loading) {
    return <div className="container-page py-16 text-sm text-muted">Chargement…</div>
  }

  if (!user) return <Navigate to="/connexion" replace />

  const updateApplication = async (
    application: JobApplication,
    patch: Record<string, unknown>,
    successMessage?: string
  ) => {
    setBusyId(application.id)
    setError(null)
    setMessage(null)
    try {
      const res = await api<{ application: JobApplication; summary: ApplicationSummary }>(
        `/api/applications/${application.id}`,
        { method: 'PATCH', body: patch }
      )
      setApplications((prev) =>
        prev.map((item) => (item.id === application.id ? res.application : item))
      )
      setSummary(res.summary)
      setNotesDrafts((prev) => ({ ...prev, [application.id]: res.application.notes ?? '' }))
      if (successMessage) setMessage(successMessage)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Mise à jour impossible.')
    } finally {
      setBusyId(null)
    }
  }

  const deleteApplication = async (application: JobApplication) => {
    if (!window.confirm(`Supprimer le suivi de « ${application.title} » ?`)) return
    setBusyId(application.id)
    setError(null)
    setMessage(null)
    try {
      const res = await api<{ summary: ApplicationSummary }>(`/api/applications/${application.id}`, {
        method: 'DELETE',
      })
      setApplications((prev) => prev.filter((item) => item.id !== application.id))
      setSummary(res.summary)
      setMessage('Candidature supprimée de votre suivi.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Suppression impossible.')
    } finally {
      setBusyId(null)
    }
  }

  const submitExternal = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setMessage(null)
    try {
      const res = await api<{ application: JobApplication; summary: ApplicationSummary }>(
        '/api/applications',
        {
          method: 'POST',
          body: {
            title: form.title.trim(),
            company: form.company.trim() || null,
            location: form.location.trim() || null,
            source_name: form.source_name.trim() || null,
            source_url: form.source_url.trim() || null,
            status: form.status,
            applied_at: form.applied_at || null,
            next_follow_up_at: form.next_follow_up_at || null,
            notes: form.notes.trim() || null,
          },
        }
      )
      setApplications((prev) => [res.application, ...prev])
      setSummary(res.summary)
      setNotesDrafts((prev) => ({ ...prev, [res.application.id]: res.application.notes ?? '' }))
      setForm({
        title: '',
        company: '',
        location: '',
        source_name: '',
        source_url: '',
        status: 'to_apply',
        applied_at: '',
        next_follow_up_at: '',
        notes: '',
      })
      setShowForm(false)
      setMessage('Candidature ajoutée à votre suivi.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ajout impossible.')
    } finally {
      setSaving(false)
    }
  }

  const tabs: { value: 'all' | ApplicationStatus; label: string; count: number }[] = [
    { value: 'all', label: 'Toutes', count: summary?.total ?? applications.length },
    ...APPLICATION_STATUSES.map((s) => ({
      value: s.value,
      label: s.label,
      count: summary?.by_status[s.value] ?? 0,
    })).filter((tab) => tab.count > 0 || tab.value === filter),
  ]

  return (
    <div className={embedded ? '' : 'container-page py-10 sm:py-14'}>
      {!embedded && (
        <Link to="/profil" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Mon espace
        </Link>
      )}

      <div className={`${embedded ? '' : 'mt-6 '}flex flex-col justify-between gap-4 sm:flex-row sm:items-end`}>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Suivi de candidatures</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">Mes candidatures</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Centralisez les offres repérées, les candidatures envoyées et vos relances. Vous savez
            toujours quoi faire ensuite.
          </p>
        </div>
        <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-primary">
          <Plus className="h-4 w-4" /> {showForm ? 'Fermer' : 'Ajouter une candidature'}
        </button>
      </div>

      {summary && (
        <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="kpi">
            <p className="text-sm text-muted">Candidatures suivies</p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">{summary.total}</p>
          </div>
          <div className="kpi">
            <p className="text-sm text-muted">Relances à faire</p>
            <p className={`mt-2 font-display text-3xl font-bold ${summary.due_count > 0 ? 'text-danger' : 'text-ink'}`}>
              {summary.due_count}
            </p>
          </div>
          <div className="kpi">
            <p className="text-sm text-muted">Relances à venir</p>
            <p className="mt-2 font-display text-3xl font-bold text-ink">{summary.upcoming_count}</p>
          </div>
          <div className="kpi">
            <p className="text-sm text-muted">Entretiens en cours</p>
            <p className="mt-2 font-display text-3xl font-bold text-accent">
              {summary.by_status.interview ?? 0}
            </p>
          </div>
        </div>
      )}

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      {showForm && (
        <form onSubmit={submitExternal} className="card mt-6 space-y-4 p-6">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">Ajouter une candidature externe</h2>
            <p className="mt-1 text-sm text-muted">
              Une offre trouvée ailleurs (site d’une entreprise, contact direct, réseau) ? Suivez-la ici.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="app-title" className="label">
                Intitulé du poste *
              </label>
              <input
                id="app-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="input"
                placeholder="Ex. : Assistante administrative"
              />
            </div>
            <div>
              <label htmlFor="app-company" className="label">
                Entreprise
              </label>
              <input
                id="app-company"
                type="text"
                value={form.company}
                onChange={(e) => setForm({ ...form, company: e.target.value })}
                className="input"
                placeholder="Nom de l’entreprise"
              />
            </div>
            <div>
              <label htmlFor="app-location" className="label">
                Lieu
              </label>
              <input
                id="app-location"
                type="text"
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className="input"
                placeholder="Lomé"
              />
            </div>
            <div>
              <label htmlFor="app-source" className="label">
                Source (où avez-vous vu l’offre ?)
              </label>
              <input
                id="app-source"
                type="text"
                value={form.source_name}
                onChange={(e) => setForm({ ...form, source_name: e.target.value })}
                className="input"
                placeholder="Site de l’entreprise, LinkedIn…"
              />
            </div>
            <div>
              <label htmlFor="app-url" className="label">
                Lien de l’offre (optionnel)
              </label>
              <input
                id="app-url"
                type="url"
                value={form.source_url}
                onChange={(e) => setForm({ ...form, source_url: e.target.value })}
                className="input"
                placeholder="https://…"
              />
            </div>
            <div>
              <label htmlFor="app-status" className="label">
                Statut
              </label>
              <select
                id="app-status"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as ApplicationStatus })}
                className="input"
              >
                {APPLICATION_STATUSES.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="app-applied" className="label">
                Date d’envoi
              </label>
              <input
                id="app-applied"
                type="date"
                value={form.applied_at}
                onChange={(e) => setForm({ ...form, applied_at: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="app-followup" className="label">
                Prochaine relance
              </label>
              <input
                id="app-followup"
                type="date"
                value={form.next_follow_up_at}
                onChange={(e) => setForm({ ...form, next_follow_up_at: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div>
            <label htmlFor="app-notes" className="label">
              Notes
            </label>
            <textarea
              id="app-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input resize-y"
              placeholder="Contact, documents envoyés, points à relancer…"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Ajout…' : 'Ajouter au suivi'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-ghost">
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="mt-8 flex flex-wrap gap-x-6 gap-y-1 border-b border-line">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => setFilter(tab.value)}
            className={`border-b-2 pb-2 text-sm font-medium transition ${
              filter === tab.value ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            <span className="ml-1.5 text-xs text-muted">({tab.count})</span>
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {fetching && <div className="card h-40 animate-pulse bg-black/[0.02]" />}

        {!fetching && applications.length === 0 && (
          <div className="card p-8 text-center">
            <h2 className="font-display text-lg font-bold text-ink">Aucune candidature suivie pour l’instant</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted">
              Depuis une fiche offre, cliquez sur « Postuler » pour l’ajouter automatiquement ici. Vous
              pouvez aussi ajouter une candidature externe.
            </p>
            <Link to="/offres" className="btn-primary mt-5">
              Parcourir les offres
            </Link>
          </div>
        )}

        {!fetching &&
          applications.length > 0 &&
          filtered.length === 0 && (
            <div className="card p-8 text-center text-sm text-muted">
              Aucune candidature pour ce statut.
            </div>
          )}

        {!fetching &&
          filtered.map((application) => {
            const busy = busyId === application.id
            const due = isDue(application)
            const notesDraft = notesDrafts[application.id] ?? application.notes ?? ''
            const notesDirty = notesDraft !== (application.notes ?? '')
            const linkedJob = application.job as JobListing | undefined
            return (
              <article
                key={application.id}
                className={`card p-5 ${due ? 'border-danger/30 bg-danger/[0.02]' : ''}`}
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-bold leading-snug text-ink">
                      {linkedJob && linkedJob.id ? (
                        <Link to={`/offres/${linkedJob.id}`} className="hover:text-accent">
                          {application.title}
                        </Link>
                      ) : (
                        application.title
                      )}
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      {application.company || 'Entreprise confidentielle'}
                      {application.location ? ` · ${application.location}` : ''}
                      {application.source_name ? ` · via ${application.source_name}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {due && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-danger">
                        <CalendarClock className="h-3.5 w-3.5" /> Relance à faire
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void deleteApplication(application)}
                      className="btn-ghost !px-2 !py-1 text-xs text-muted hover:text-danger"
                      aria-label="Supprimer cette candidature"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label htmlFor={`status-${application.id}`} className="label">
                      Statut
                    </label>
                    <select
                      id={`status-${application.id}`}
                      value={application.status}
                      disabled={busy}
                      onChange={(e) =>
                        void updateApplication(
                          application,
                          { status: e.target.value as ApplicationStatus },
                          'Statut mis à jour.'
                        )
                      }
                      className="input"
                    >
                      {APPLICATION_STATUSES.map((status) => (
                        <option key={status.value} value={status.value}>
                          {status.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor={`applied-${application.id}`} className="label">
                      Date d’envoi
                    </label>
                    <input
                      id={`applied-${application.id}`}
                      type="date"
                      value={toDateInput(application.applied_at)}
                      disabled={busy}
                      onChange={(e) =>
                        void updateApplication(application, {
                          applied_at: e.target.value || null,
                        })
                      }
                      className="input"
                    />
                  </div>
                  <div>
                    <label htmlFor={`followup-${application.id}`} className="label">
                      Prochaine relance
                    </label>
                    <input
                      id={`followup-${application.id}`}
                      type="date"
                      value={toDateInput(application.next_follow_up_at)}
                      disabled={busy}
                      onChange={(e) =>
                        void updateApplication(application, {
                          next_follow_up_at: e.target.value || null,
                        })
                      }
                      className="input"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label htmlFor={`notes-${application.id}`} className="label">
                    Notes
                  </label>
                  <textarea
                    id={`notes-${application.id}`}
                    rows={2}
                    value={notesDraft}
                    disabled={busy}
                    onChange={(e) =>
                      setNotesDrafts((prev) => ({ ...prev, [application.id]: e.target.value }))
                    }
                    className="input resize-y"
                    placeholder="Contact, documents envoyés, points à relancer…"
                  />
                  {notesDirty && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        void updateApplication(
                          application,
                          { notes: notesDraft.trim() || null },
                          'Notes enregistrées.'
                        )
                      }
                      className="btn-secondary mt-2 !py-1.5 text-xs"
                    >
                      Enregistrer les notes
                    </button>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-muted">
                  {application.applied_at && <span>Envoyée le {formatDate(application.applied_at)}</span>}
                  {application.next_follow_up_at && (
                    <span>
                      Relance le {formatDate(application.next_follow_up_at)} ·{' '}
                      {statusLabels[application.status]}
                    </span>
                  )}
                  {linkedJob?.status === 'active' && linkedJob.id && (
                    <Link to={`/offres/${linkedJob.id}`} className="font-medium text-accent hover:underline">
                      Voir l’offre
                    </Link>
                  )}
                  {application.source_url && (
                    <a
                      href={application.source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      Ouvrir la source <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </article>
            )
          })}
      </div>
    </div>
  )
}

export function Applications() {
  return <ApplicationsContent />
}
