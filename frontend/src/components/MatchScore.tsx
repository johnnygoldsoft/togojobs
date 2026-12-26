import { Target } from 'lucide-react'

function matchScoreLabel(score: number): string {
  if (score >= 75) return 'Excellent match'
  if (score >= 50) return 'Bon match'
  if (score >= 25) return 'Match partiel'
  return 'Faible correspondance'
}

function matchScoreTone(score: number): string {
  if (score >= 75) return 'border-accent/25 bg-accent-soft text-accent'
  if (score >= 50) return 'border-gold/30 bg-gold-soft text-gold'
  return 'border-line bg-paper text-ink-soft'
}

function matchScoreBackground(score: number): string {
  if (score >= 50) return 'var(--grad-brand)'
  if (score >= 25) return 'var(--grad-gold)'
  return 'var(--line-strong)'
}

export function MatchScoreBadge({
  score,
  className = '',
  showLabel = false,
}: {
  score: number
  className?: string
  showLabel?: boolean
}) {
  const safe = Math.max(0, Math.min(100, Math.round(score)))
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold ${matchScoreTone(safe)} ${className}`}
      aria-label={`Score de correspondance avec votre CV : ${safe} %`}
      title={`${matchScoreLabel(safe)} — correspondance avec votre CV`}
    >
      <Target className="h-3.5 w-3.5" aria-hidden="true" />
      {safe} % match{showLabel ? ` · ${matchScoreLabel(safe)}` : ''}
    </span>
  )
}

export function MatchScoreBar({
  score,
  label = 'Correspondance avec votre CV',
  className = '',
}: {
  score: number
  label?: string
  className?: string
}) {
  const safe = Math.max(0, Math.min(100, Math.round(score)))
  return (
    <div
      className={`h-2 overflow-hidden rounded-full bg-ink/[0.06] ${className}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
    >
      <div
        className="h-full rounded-full transition-[width] duration-700 ease-out"
        style={{
          width: `${safe}%`,
          background: safe > 0 ? matchScoreBackground(safe) : undefined,
        }}
      />
    </div>
  )
}
