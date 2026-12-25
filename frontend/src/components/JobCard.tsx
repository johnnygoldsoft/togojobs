import { Link } from 'react-router-dom'
import { Bookmark } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { formatDateShort, daysLeft } from '../lib/format'
import type { JobListing } from '../lib/types'

export function JobCard({ job }: { job: JobListing }) {
  const { favorites, toggleFavorite } = useAuth()
  const isFavorite = favorites.includes(job.id)
  const remaining = daysLeft(job.deadline_at)

  return (
    <article className="card flex flex-col p-5 transition hover:border-line-strong">
      <div className="mb-2 flex items-start justify-between gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
          {job.job_type}
          {job.category ? ` · ${job.category}` : ''}
        </p>
        <button
          type="button"
          onClick={() => toggleFavorite(job.id)}
          aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className={`rounded-md p-1.5 transition ${
            isFavorite ? 'text-accent' : 'text-muted hover:bg-black/[0.04] hover:text-ink'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <h3 className="font-display text-lg font-bold leading-snug tracking-tight text-ink">
        <Link to={`/offres/${job.id}`} className="hover:text-accent">
          {job.title}
        </Link>
      </h3>

      <p className="mt-1 text-sm text-muted">
        {job.company || 'Entreprise confidentielle'} · {job.location || 'Togo'}
      </p>

      {job.summary && (
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-ink-soft">{job.summary}</p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span>
          {job.verification_status === 'verified'
            ? 'Vérifiée · '
            : job.verification_status === 'suspect'
              ? 'Signalée · '
              : ''}
          {job.deadline_at
            ? remaining !== null && remaining >= 0
              ? `Expire le ${formatDateShort(job.deadline_at)}`
              : 'Date limite dépassée'
            : job.published_at
              ? `Publié le ${formatDateShort(job.published_at)}`
              : 'Offre active'}
        </span>
        <Link to={`/offres/${job.id}`} className="font-semibold text-accent hover:underline">
          Voir l’offre
        </Link>
      </div>
    </article>
  )
}
