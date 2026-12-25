import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Bookmark, Calendar, ExternalLink, MapPin } from 'lucide-react'
import { ShareButtons } from '../components/ShareButtons'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applySeo } from '../lib/seo'
import { daysLeft, formatDate } from '../lib/format'
import type { JobListing } from '../lib/types'

export function JobDetail() {
  const { id } = useParams()
  const { favorites, toggleFavorite } = useAuth()
  const [job, setJob] = useState<JobListing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
          title: `${res.title}${res.company ? ` — ${res.company}` : ''} | TogoJobs`,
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

  if (loading) {
    return (
      <div className="container-page py-14">
        <div className="card h-72 animate-pulse bg-black/[0.02]" />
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

  return (
    <div className="container-page py-10 sm:py-14">
      <Link to="/offres" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Toutes les offres
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <div className="card p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">
              {job.job_type}
              {job.category ? ` · ${job.category}` : ''}
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
              {job.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
              <span>{job.company || 'Entreprise confidentielle'}</span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-muted" /> {job.location || 'Togo'}
              </span>
              {job.published_at && (
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-muted" /> Publié le {formatDate(job.published_at)}
                </span>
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
              <h2 className="font-display text-lg font-bold text-ink">Partager cette offre</h2>
              <div className="mt-3">
                <ShareButtons url={shareUrl} title={shareTitle} />
              </div>
            </div>
          </div>
        </div>

        <aside className="lg:col-span-4">
          <div className="card sticky top-24 p-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">Candidature</p>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Vous serez redirigé vers{' '}
              <span className="font-semibold text-ink">{job.source?.name || 'la source'}</span> pour
              consulter l’annonce complète et postuler.
            </p>

            <a
              href={job.source_url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                trackEvent('job_click', {
                  path: `/offres/${job.id}`,
                  subject_type: 'job',
                  subject_id: job.id,
                  metadata: { source: job.source?.name },
                })
              }
              className="btn-accent mt-5 w-full"
            >
              Postuler sur {job.source?.name || 'la source'}
              <ExternalLink className="h-4 w-4" />
            </a>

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
            </dl>
          </div>
        </aside>
      </div>
    </div>
  )
}
