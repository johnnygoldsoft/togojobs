import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowUpRight, Bookmark, Building2, MapPin } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { MatchScoreBadge, MatchScoreBar } from './MatchScore'
import { formatDateShort, daysLeft } from '../lib/format'
import type { JobListing } from '../lib/types'

export function JobCard({ job }: { job: JobListing }) {
  const { favorites, toggleFavorite, cvScores, cvDetails } = useAuth()
  const isFavorite = favorites.includes(job.id)
  const remaining = daysLeft(job.deadline_at)
  const isVerified = job.verification_status === 'verified'
  const isSuspect = job.verification_status === 'suspect'
  const matchScore = cvScores ? cvScores[job.id] : undefined
  const matchDetail = cvDetails ? cvDetails[job.id] : undefined

  return (
    <article className="card card-hover group relative flex h-full flex-col overflow-hidden p-5">
      <span
        className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
        style={{ backgroundImage: 'var(--grad-brand)' }}
        aria-hidden="true"
      />

      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-accent-soft px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-accent">
            {job.job_type}
          </span>
          {job.category && (
            <span className="text-xs font-medium text-muted">{job.category}</span>
          )}
        </div>
        <motion.button
          whileTap={{ scale: 0.82 }}
          type="button"
          onClick={() => toggleFavorite(job.id)}
          aria-label={isFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          className={`-mr-1 -mt-1 rounded-full p-2 transition ${
            isFavorite
              ? 'bg-gold-soft text-gold'
              : 'text-muted hover:bg-ink/[0.05] hover:text-ink'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </motion.button>
      </div>

      <h3 className="font-display text-lg font-bold leading-snug tracking-tight text-ink">
        <Link to={`/offres/${job.id}`} className="transition-colors hover:text-accent">
          {job.title}
        </Link>
      </h3>

      {typeof matchScore === 'number' && (
        <div className="mt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <MatchScoreBadge score={matchScore} />
            {matchDetail && matchDetail.keywords_count > 0 && (
              <span className="text-[11px] font-medium text-muted">
                {matchDetail.matched_count}/{matchDetail.keywords_count} mots-clés de l’offre
              </span>
            )}
          </div>
          <MatchScoreBar score={matchScore} className="mt-2" />
          {matchDetail && matchDetail.matched.length > 0 && (
            <p className="mt-1.5 line-clamp-1 text-[11px] text-muted">
              Présents dans votre CV :{' '}
              <span className="font-medium text-ink-soft">{matchDetail.matched.slice(0, 3).join(', ')}</span>
            </p>
          )}
        </div>
      )}

      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
        <span className="inline-flex items-center gap-1.5">
          <Building2 className="h-3.5 w-3.5 text-muted/80" />
          {job.company || 'Entreprise confidentielle'}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-muted/80" />
          {job.location || 'Togo'}
        </span>
      </p>

      {job.summary && (
        <p className="mt-3 line-clamp-2 flex-1 text-sm leading-6 text-ink-soft">{job.summary}</p>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-muted">
        <span>
          {isVerified ? 'Vérifiée · ' : isSuspect ? 'Signalée · ' : ''}
          {job.deadline_at
            ? remaining !== null && remaining >= 0
              ? `Expire le ${formatDateShort(job.deadline_at)}`
              : 'Date limite dépassée'
            : job.published_at
              ? `Publié le ${formatDateShort(job.published_at)}`
              : 'Offre active'}
        </span>
        <Link
          to={`/offres/${job.id}`}
          className="inline-flex shrink-0 items-center gap-1 font-semibold text-accent transition hover:text-accent-hover"
        >
          Voir l’offre
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </article>
  )
}
