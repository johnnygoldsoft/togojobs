import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ArrowLeft, FileText, Search, Trash2, Upload } from 'lucide-react'
import { PreparationPanel } from '../components/PreparationPanel'
import { MatchScoreBadge } from '../components/MatchScore'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applySeo } from '../lib/seo'
import type { AuthUser, JobListing, JobsResponse } from '../lib/types'

export function PreparationContent({ embedded = false }: { embedded?: boolean }) {
  const { user, loading, setUser, loadMatches, clearCvScores, cvScores } = useAuth()

  const [cvLoading, setCvLoading] = useState(false)
  const [cvError, setCvError] = useState<string | null>(null)
  const [cvMsg, setCvMsg] = useState<string | null>(null)
  const [prepVersion, setPrepVersion] = useState(0)

  const [jobs, setJobs] = useState<JobListing[]>([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState<string | null>(null)
  const [jobQuery, setJobQuery] = useState('')
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null)

  useEffect(() => {
    if (!embedded) applySeo({ title: 'CV & préparation — Kekeli Emploi' })
  }, [embedded])

  const hasCv = Boolean(user?.cv_path && (user.cv_keywords?.length ?? 0) > 0)

  useEffect(() => {
    if (loading) return
    let active = true
    setJobsLoading(true)
    const sortMode = hasCv ? 'relevance' : 'recent'
    api<JobsResponse>(`/api/jobs?page=1&sort=${sortMode}`)
      .then((res) => {
        if (!active) return
        const list = res.jobs.data ?? []
        setJobs(list)
        setSelectedJobId(list[0]?.id ?? null)
      })
      .catch(() => {
        if (active) setJobsError('Impossible de charger les offres.')
      })
      .finally(() => {
        if (active) setJobsLoading(false)
      })
    return () => {
      active = false
    }
  }, [loading, hasCv, user?.cv_path])

  const sortedJobs = useMemo(() => {
    if (!cvScores) return jobs
    return [...jobs].sort((a, b) => (cvScores[b.id] ?? -1) - (cvScores[a.id] ?? -1))
  }, [jobs, cvScores])

  if (loading) {
    return <div className="container-page py-16 text-sm text-muted">Chargement…</div>
  }

  if (!user) return <Navigate to="/connexion" replace />

  const searchJobs = async (e: React.FormEvent) => {
    e.preventDefault()
    setJobsLoading(true)
    setJobsError(null)
    const params = new URLSearchParams({ page: '1', sort: hasCv ? 'relevance' : 'recent' })
    if (jobQuery.trim()) params.set('q', jobQuery.trim())
    try {
      const res = await api<JobsResponse>(`/api/jobs?${params.toString()}`)
      const list = res.jobs.data ?? []
      setJobs(list)
      setSelectedJobId(list[0]?.id ?? null)
    } catch {
      setJobsError('Impossible de charger les offres.')
    } finally {
      setJobsLoading(false)
    }
  }

  const uploadCv = async (file: File) => {
    setCvLoading(true)
    setCvError(null)
    setCvMsg(null)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      const data = await api<{
        user: AuthUser
        top_keywords?: string[]
        keywords_count?: number
      }>('/api/profile/cv', {
        method: 'POST',
        body: formData,
      })
      setUser(data.user)
      await loadMatches()
      setPrepVersion((v) => v + 1)
      const count = data.keywords_count ?? data.top_keywords?.length ?? 0
      setCvMsg(
        `CV analysé : ${count} mot${count > 1 ? 's' : ''}-clé${count > 1 ? 's' : ''} détecté${count > 1 ? 's' : ''}. Score de correspondance mis à jour sur les offres.`
      )
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Impossible d’analyser ce PDF.')
    } finally {
      setCvLoading(false)
    }
  }

  const removeCv = async () => {
    if (!window.confirm('Supprimer votre CV enregistré ?')) return
    setCvLoading(true)
    setCvError(null)
    setCvMsg(null)
    try {
      const data = await api<{ user: AuthUser }>('/api/profile/cv', { method: 'DELETE' })
      setUser(data.user)
      clearCvScores()
      setPrepVersion((v) => v + 1)
      setCvMsg('CV supprimé.')
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Erreur lors de la suppression.')
    } finally {
      setCvLoading(false)
    }
  }

  const selectedJob = jobs.find((job) => job.id === selectedJobId) ?? null
  const profile = user.cv_profile
  const profileItems = [
    profile?.years_experience != null
      ? `${profile.years_experience} an${profile.years_experience > 1 ? 's' : ''} d’expérience`
      : null,
    profile?.education ?? null,
    profile?.languages?.length ? profile.languages.join(', ') : null,
  ].filter(Boolean) as string[]

  return (
    <div className={embedded ? '' : 'container-page py-10 sm:py-14'}>
      {!embedded && (
        <Link to="/profil?tab=preparation" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Mon espace
        </Link>
      )}

      <div className={embedded ? '' : 'mt-6'}>
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">
          Préparation de candidature
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
          CV & préparation
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Importez votre CV, choisissez une offre et obtenez les mots-clés à mettre en avant, votre
          checklist de pièces et un modèle de lettre de motivation prêt à adapter.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <aside className="space-y-6 lg:col-span-4">
          <section className="card p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-ink">Mon CV</h2>
                <p className="mt-1 text-sm text-muted">
                  {user.cv_path
                    ? 'CV actif : il sert à comparer vos compétences aux offres.'
                    : 'Importez votre CV PDF pour activer le diagnostic.'}
                </p>
              </div>
              <FileText className="h-5 w-5 shrink-0 text-accent" />
            </div>

            {cvMsg && (
              <div className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent">
                <p>{cvMsg}</p>
                {user.cv_path && (
                  <Link
                    to="/offres?sort=relevance"
                    className="mt-1.5 inline-flex text-xs font-semibold underline underline-offset-4"
                  >
                    Voir les offres classées par pertinence
                  </Link>
                )}
              </div>
            )}
            {cvError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{cvError}</p>}

            {profileItems.length > 0 && (
              <div className="mt-4 rounded-lg border border-line bg-paper p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Profil détecté
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {profileItems.map((item) => (
                    <span key={item} className="chip">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {user.cv_keywords && user.cv_keywords.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Mots-clés extraits
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {user.cv_keywords.slice(0, 16).map((word) => (
                    <span
                      key={word}
                      className="rounded-full border border-line bg-paper px-2.5 py-1 text-xs text-ink-soft"
                    >
                      {word}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <label className="btn-secondary cursor-pointer !py-2 text-sm">
                <Upload className="h-4 w-4" />
                {cvLoading ? 'Analyse…' : user.cv_path ? 'Remplacer le CV' : 'Importer mon CV (PDF)'}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={cvLoading}
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void uploadCv(file)
                    e.target.value = ''
                  }}
                />
              </label>
              {user.cv_path && (
                <button
                  type="button"
                  disabled={cvLoading}
                  onClick={() => void removeCv()}
                  className="btn-ghost !py-2 text-sm text-danger hover:bg-danger/5 hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" /> Supprimer
                </button>
              )}
            </div>
            <p className="mt-3 text-xs text-muted">PDF uniquement, 5 Mo maximum. Votre fichier reste privé.</p>
          </section>

          <section className="card p-5">
            <h2 className="font-display text-lg font-bold text-ink">Offre à préparer</h2>
            <form onSubmit={searchJobs} className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="text"
                  value={jobQuery}
                  onChange={(e) => setJobQuery(e.target.value)}
                  placeholder="Rechercher un poste…"
                  className="input !pl-9"
                  aria-label="Rechercher une offre"
                />
              </div>
              <button type="submit" className="btn-secondary !px-3 !py-2 text-sm">
                Chercher
              </button>
            </form>

            {jobsError && <p className="mt-3 text-sm text-danger">{jobsError}</p>}

            <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto pr-1">
              {jobsLoading && <div className="h-24 animate-pulse rounded-lg bg-black/[0.03]" />}
              {!jobsLoading && jobs.length === 0 && (
                <p className="text-sm text-muted">Aucune offre trouvée pour cette recherche.</p>
              )}
              {!jobsLoading &&
                sortedJobs.map((job) => {
                  const selected = job.id === selectedJobId
                  const score = cvScores ? cvScores[job.id] : undefined
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => {
                        setSelectedJobId(job.id)
                        trackEvent('preparation_viewed', {
                          path: '/mon-espace/preparation',
                          subject_type: 'job',
                          subject_id: job.id,
                        })
                      }}
                      className={`w-full rounded-lg border p-3 text-left transition ${
                        selected
                          ? 'border-accent/40 bg-accent-soft/60'
                          : 'border-line bg-paper/50 hover:border-ink/20 hover:bg-paper'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-sm font-semibold leading-snug text-ink">{job.title}</p>
                        {typeof score === 'number' && (
                          <MatchScoreBadge score={score} className="shrink-0 !px-2" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted">
                        {job.company || 'Entreprise confidentielle'}
                        {job.location ? ` · ${job.location}` : ''} · {job.job_type}
                      </p>
                    </button>
                  )
                })}
            </div>
          </section>
        </aside>

        <section className="lg:col-span-8">
          {selectedJob ? (
            <div className="card p-6">
              <div className="flex flex-col justify-between gap-2 border-b border-line pb-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Diagnostic et préparation
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold leading-snug text-ink">
                    {selectedJob.title}
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    {selectedJob.company || 'Entreprise confidentielle'}
                    {selectedJob.location ? ` · ${selectedJob.location}` : ''} · {selectedJob.job_type}
                  </p>
                </div>
                <Link to={`/offres/${selectedJob.id}`} className="btn-secondary shrink-0 !py-2 text-sm">
                  Voir l’offre
                </Link>
              </div>
              <div className="mt-5">
                <PreparationPanel jobId={selectedJob.id} refreshKey={prepVersion} />
              </div>
            </div>
          ) : (
            <div className="card p-8 text-center">
              <p className="font-medium text-ink">Choisissez une offre à préparer</p>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
                Sélectionnez une offre dans la liste ou recherchez un poste pour lancer le diagnostic
                CV et préparer votre candidature.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

export function Preparation() {
  return <PreparationContent />
}
