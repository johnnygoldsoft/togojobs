import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, Calendar, ExternalLink, Flag, MapPin, ShieldAlert, ShieldCheck } from 'lucide-react'
import { ShareButtons } from '../components/ShareButtons'
import { PreparationPanel } from '../components/PreparationPanel'
import { MatchScoreBadge, MatchScoreBar } from '../components/MatchScore'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import { daysLeft, formatDate, formatDateShort } from '../lib/format'
import type { JobListing } from '../lib/types'

const REPORT_REASONS: { value: string; label: string }[] = [
  { value: 'frais_dossier', label: 'Frais de dossier ou d’argent demandés' },
  { value: 'fausse_entreprise', label: 'Fausse entreprise ou faux recruteur' },
  { value: 'arnaque', label: 'Arnaque ou tentative d’escroquerie' },
  { value: 'spam', label: 'Spam ou annonce sans rapport' },
  { value: 'autre', label: 'Autre' },
]

export function JobDetail() {
  const { id } = useParams()
  const { favorites, toggleFavorite, user, cvScores, cvDetails } = useAuth()
  const [job, setJob] = useState<JobListing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [trackedMsg, setTrackedMsg] = useState<string | null>(null)
  const [prepOpen, setPrepOpen] = useState(false)

  const [reportOpen, setReportOpen] = useState(false)
  const [reportReason, setReportReason] = useState('arnaque')
  const [reportDetails, setReportDetails] = useState('')
  const [reporting, setReporting] = useState(false)
  const [reportMsg, setReportMsg] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    api<JobListing>(`/api/jobs/${id}`)
      .then((res) => {
        if (!active) return
        setJob(res)
        trackEvent('job_view', { path: `/offres/${id}`, subject_type: 'job', subject_id: res.id })
        applySeo({
          title: `${res.title}${res.company ? ` — ${res.company}` : ''} | ${getSiteName()}`,
          description: res.summary || `Offre ${res.job_type} au Togo.`,
          url: window.location.href,
          type: 'article',
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'JobPosting',
            title: res.title,
            description: res.summary || res.title,
            datePosted: res.published_at || undefined,
            validThrough: res.deadline_at || undefined,
            employmentType: res.job_type,
            hiringOrganization: res.company ? { '@type': 'Organization', name: res.company } : undefined,
            jobLocation: {
              '@type': 'Place',
              address: { '@type': 'PostalAddress', addressLocality: res.location || 'Togo', addressCountry: 'TG' },
            },
          },
        })
      })
      .catch(() => {
        if (active) setError('Cette offre est introuvable ou n’est plus disponible.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [id])

  const trackApplication = async (status: 'applied' | 'to_apply') => {
    if (!user || !job) return
    try {
      const res = await api<{ already_exists: boolean }>('/api/applications', {
        method: 'POST',
        body: { job_listing_id: job.id, status },
      })
      setTrackedMsg(
        res.already_exists
          ? 'Cette offre est déjà dans votre suivi de candidatures.'
          : status === 'applied'
            ? 'Candidature ajoutée à votre suivi.'
            : 'Offre ajoutée à votre suivi (statut « À postuler »).'
      )
    } catch {
      // Ne pas bloquer l’accès à l’offre source en cas d’erreur réseau.
    }
  }

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!job) return
    setReporting(true)
    setReportError(null)
    setReportMsg(null)
    try {
      const res = await api<{ message: string }>(`/api/jobs/${job.id}/report`, {
        method: 'POST',
        body: { reason: reportReason, details: reportDetails.trim() || null },
      })
      setReportMsg(res.message)
      setReportDetails('')
      trackEvent('report_submitted', { path: `/offres/${job.id}`, subject_type: 'job', subject_id: job.id })
      if (job.verification_status !== 'suspect') {
        setJob((prev) => (prev ? { ...prev, reports_count: (prev.reports_count ?? 0) + 1 } : prev))
      }
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Impossible d’envoyer le signalement.')
    } finally {
      setReporting(false)
    }
  }

  if (loading) {
    return (
      <div className="container-page py-14">
        <div className="skeleton h-72" />
      </div>
    )
  }

  if (error || !job) {
    return (
      <div className="container-page py-20 text-center">
        <p className="font-display text-xl font-bold text-ink">{error || 'Offre introuvable.'}</p>
        <Link to="/offres" className="btn-primary mt-5">
          Retour aux offres
        </Link>
      </div>
    )
  }

  const isFavorite = favorites.includes(job.id)
  const remaining = daysLeft(job.deadline_at)
  const shareUrl = `${window.location.origin}/offres/${job.id}`
  const shareTitle = `${job.title}${job.company ? ` — ${job.company}` : ''}`
  const verification = job.verification_status ?? 'unverified'
  const sourceName = job.source?.name || 'notre source partenaire'
  const matchScore = cvScores ? cvScores[job.id] : undefined
  const matchDetail = cvDetails ? cvDetails[job.id] : undefined

  return (
    <div className="container-page py-10 sm:py-14">
      <Link to="/offres" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Toutes les offres
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="card relative overflow-hidden p-6 sm:p-8">
            <span
              className="absolute inset-x-0 top-0 h-1"
              style={{ backgroundImage: 'var(--grad-brand)' }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-teal/10 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative">
              <p className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent">
                  {job.job_type}
                </span>
                {job.category && <span className="text-xs font-medium text-muted">{job.category}</span>}
                {typeof matchScore === 'number' && <MatchScoreBadge score={matchScore} showLabel />}
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
                {job.title}
              </h1>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
                <span className="font-medium">{job.company || 'Entreprise confidentielle'}</span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-teal" /> {job.location || 'Togo'}
                </span>
                {job.published_at && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-gold" /> Publié le {formatDate(job.published_at)}
                  </span>
                )}
              </div>
            </div>

            {/* Confiance & transparence */}
            <div
              className={`mt-6 rounded-lg border p-4 text-sm leading-6 ${
                verification === 'suspect'
                  ? 'border-danger/25 bg-danger/5'
                  : verification === 'verified'
                    ? 'border-accent/20 bg-accent-soft/60'
                    : 'border-line bg-paper'
              }`}
            >
              {verification === 'verified' ? (
                <p className="flex items-start gap-2 text-ink-soft">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>
                    <span className="font-semibold text-ink">Annonce vérifiée par notre équipe.</span> Les
                    informations principales ont été contrôlées avant publication.
                  </span>
                </p>
              ) : verification === 'suspect' ? (
                <p className="flex items-start gap-2 text-ink-soft">
                  <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  <span>
                    <span className="font-semibold text-danger">Annonce signalée : prudence.</span> Des
                    candidats ont rapporté un problème. Ne versez jamais d’argent et ne communiquez pas
                    de données bancaires pour postuler.
                  </span>
                </p>
              ) : (
                <p className="text-ink-soft">
                  <span className="font-semibold text-ink">Annonce non vérifiée par notre équipe.</span> Elle
                  est collectée automatiquement depuis {sourceName}. Avant de postuler, vérifiez
                  l’employeur et ne payez jamais de frais de dossier.
                </p>
              )}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  Source : {sourceName}
                  {job.published_at ? ` · Collectée le ${formatDateShort(job.published_at)}` : ''}
                  {typeof job.reports_count === 'number' && job.reports_count > 0
                    ? ` · ${job.reports_count} signalement${job.reports_count > 1 ? 's' : ''}`
                    : ''}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((v) => !v)
                    setReportMsg(null)
                    setReportError(null)
                  }}
                  className="inline-flex items-center gap-1.5 font-medium text-muted transition hover:text-ink"
                >
                  <Flag className="h-3.5 w-3.5" />
                  {reportOpen ? 'Fermer' : 'Signaler cette offre'}
                </button>
              </div>

              {reportMsg && <p className="mt-3 text-sm font-medium text-accent">{reportMsg}</p>}

              {reportOpen && !reportMsg && (
                <form onSubmit={submitReport} className="mt-4 space-y-3 border-t border-line pt-4">
                  <div>
                    <label htmlFor="report-reason" className="label">
                      Motif du signalement
                    </label>
                    <select
                      id="report-reason"
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      className="input"
                    >
                      {REPORT_REASONS.map((reason) => (
                        <option key={reason.value} value={reason.value}>
                          {reason.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="report-details" className="label">
                      Précisions (optionnel)
                    </label>
                    <textarea
                      id="report-details"
                      rows={2}
                      maxLength={1000}
                      value={reportDetails}
                      onChange={(e) => setReportDetails(e.target.value)}
                      className="input resize-y"
                      placeholder="Décrivez brièvement ce qui vous fait douter."
                    />
                  </div>
                  {reportError && <p className="text-sm text-danger">{reportError}</p>}
                  <div className="flex flex-wrap gap-2">
                    <button type="submit" disabled={reporting} className="btn-primary !py-2 text-sm">
                      {reporting ? 'Envoi…' : 'Envoyer le signalement'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReportOpen(false)}
                      className="btn-ghost !py-2 text-sm"
                    >
                      Annuler
                    </button>
                  </div>
                  <p className="text-xs text-muted">
                    Votre signalement est confidentiel et examiné par notre équipe. En cas d’urgence,
                    contactez les autorités compétentes.
                  </p>
                </form>
              )}
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-display text-lg font-bold text-ink">À propos de l’offre</h2>
              <p className="mt-3 whitespace-pre-line text-[15px] leading-7 text-ink-soft">
                {job.summary ||
                  'Consultez l’annonce complète et postulez directement sur le site de la source.'}
              </p>
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
                    Préparation de candidature
                  </p>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-ink">
                    Préparez votre candidature
                  </h2>
                  <p className="mt-1 text-sm leading-6 text-muted">
                    Comparez votre CV aux mots-clés de l’offre, cochez vos pièces et adaptez un modèle de
                    lettre de motivation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPrepOpen((v) => !v)}
                  className="btn-secondary shrink-0 !py-2 text-sm"
                >
                  {prepOpen ? 'Masquer la préparation' : 'Ouvrir la préparation'}
                </button>
              </div>
              {prepOpen && (
                <div className="mt-5">
                  <PreparationPanel jobId={job.id} />
                </div>
              )}
            </div>

            <div className="mt-8 border-t border-line pt-6">
              <h2 className="font-display text-lg font-bold text-ink">Partager cette offre</h2>
              <div className="mt-3">
                <ShareButtons url={shareUrl} title={shareTitle} />
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="card sticky top-24 p-6">
            {typeof matchScore === 'number' && (
              <div className="mb-5 rounded-xl border border-line bg-paper p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Correspondance avec votre CV
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
                    {matchScore} %
                  </span>
                  <MatchScoreBadge score={matchScore} />
                </div>
                <MatchScoreBar score={matchScore} className="mt-2.5" />
                {matchDetail && matchDetail.keywords_count > 0 && (
                  <p className="mt-2 text-xs text-muted">
                    {matchDetail.matched_count}/{matchDetail.keywords_count} mots-clés de l’offre présents
                    dans votre CV.
                  </p>
                )}
                {matchDetail && matchDetail.matched.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {matchDetail.matched.map((word) => (
                      <span
                        key={word}
                        className="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                )}
                {!prepOpen && (
                  <button
                    type="button"
                    onClick={() => setPrepOpen(true)}
                    className="btn-secondary mt-3 w-full !py-2 text-sm"
                  >
                    Voir le diagnostic complet
                  </button>
                )}
              </div>
            )}

            {user && !cvScores && (
              <div className="mb-5 rounded-xl border border-dashed border-line-strong bg-paper p-4 text-sm leading-6 text-ink-soft">
                <p className="font-semibold text-ink">Connaissez votre score de correspondance</p>
                <p className="mt-1 text-xs leading-5 text-muted">
                  Importez votre CV pour comparer vos compétences aux mots-clés de chaque offre.
                </p>
                <Link to="/profil?tab=preparation" className="mt-2 inline-flex text-xs font-semibold text-accent hover:underline">
                  Analyser mon CV
                </Link>
              </div>
            )}

            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Candidature</p>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Vous serez redirigé vers{' '}
              <span className="font-semibold text-ink">{sourceName}</span> pour consulter l’annonce
              complète et postuler.
            </p>

            <a
              href={job.source_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                trackEvent('job_click', {
                  path: `/offres/${job.id}`,
                  subject_type: 'job',
                  subject_id: job.id,
                  metadata: { source: job.source?.name },
                })
                void trackApplication('applied')
              }}
              className="btn-accent mt-5 w-full"
            >
              Postuler sur {sourceName}
              <ExternalLink className="h-4 w-4" />
            </a>

            {user ? (
              <button
                type="button"
                onClick={() => void trackApplication('to_apply')}
                className="btn-secondary mt-3 w-full"
              >
                Ajouter « à postuler » à mon suivi
              </button>
            ) : (
              <p className="mt-3 text-xs leading-5 text-muted">
                <Link to="/connexion" className="font-medium text-accent hover:underline">
                  Connectez-vous
                </Link>{' '}
                pour suivre automatiquement vos candidatures et vos relances.
              </p>
            )}

            {trackedMsg && (
              <p className="mt-3 rounded-lg bg-accent-soft p-3 text-xs leading-5 text-accent">
                {trackedMsg}{' '}
                <Link to="/mon-espace/candidatures" className="font-semibold underline">
                  Voir mon suivi
                </Link>
              </p>
            )}

            <button
              type="button"
              onClick={() => toggleFavorite(job.id)}
              className="btn-secondary mt-3 w-full"
            >
              <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current text-accent' : ''}`} />
              {isFavorite ? 'Enregistrée dans vos favoris' : 'Enregistrer cette offre'}
            </button>

            <dl className="mt-6 space-y-3 border-t border-line pt-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Contrat</dt>
                <dd className="font-medium text-ink">{job.job_type}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Lieu</dt>
                <dd className="font-medium text-ink">{job.location || 'Togo'}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Date limite</dt>
                <dd className="font-medium text-ink">
                  {job.deadline_at ? formatDate(job.deadline_at) : 'Non précisée'}
                </dd>
              </div>
              {job.deadline_at && remaining !== null && remaining >= 0 && (
                <div className="flex justify-between gap-4">
                  <dt className="text-muted">Temps restant</dt>
                  <dd className="font-medium text-ink">
                    {remaining === 0 ? 'Dernier jour' : `${remaining} jour${remaining > 1 ? 's' : ''}`}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Vérification</dt>
                <dd
                  className={`font-medium ${
                    verification === 'verified'
                      ? 'text-accent'
                      : verification === 'suspect'
                        ? 'text-danger'
                        : 'text-ink-soft'
                  }`}
                >
                  {verification === 'verified'
                    ? 'Vérifiée'
                    : verification === 'suspect'
                      ? 'Signalée'
                      : 'Non vérifiée'}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}
