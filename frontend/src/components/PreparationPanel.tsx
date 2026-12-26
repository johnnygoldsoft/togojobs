import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, Copy, RefreshCcw } from 'lucide-react'
import { api } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import type { PreparationResponse } from '../lib/types'

export function PreparationPanel({ jobId, refreshKey = 0 }: { jobId: number; refreshKey?: number }) {
  const { user } = useAuth()
  const [data, setData] = useState<PreparationResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [letter, setLetter] = useState('')
  const [copied, setCopied] = useState(false)
  const [checked, setChecked] = useState<Record<string, boolean>>({})

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    setData(null)
    api<PreparationResponse>(`/api/jobs/${jobId}/preparation`)
      .then((res) => {
        if (!active) return
        setData(res)
        setLetter(res.letter)
        setChecked({})
      })
      .catch(() => {
        if (active) setError('Impossible de préparer cette candidature pour le moment.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [jobId, refreshKey])

  const copyLetter = async () => {
    try {
      await navigator.clipboard.writeText(letter)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (loading) {
    return <div className="skeleton h-52" />
  }

  if (error || !data) {
    return <p className="card p-5 text-sm text-danger">{error || 'Préparation indisponible.'}</p>
  }

  const { diagnostic, has_cv: hasCv } = data
  const checkedCount = data.checklist.filter((item) => checked[item.key]).length

  return (
    <div className="space-y-5">
      {!hasCv && (
        <div className="rounded-lg border border-line bg-paper p-4 text-sm leading-6 text-ink-soft">
          {user ? (
            <>
              Déposez votre CV dans{' '}
              <Link to="/mon-espace/preparation" className="font-semibold text-accent hover:underline">
                Mon espace · CV & préparation
              </Link>{' '}
              pour comparer automatiquement vos compétences aux mots-clés de cette offre.
            </>
          ) : (
            <>
              <Link to="/connexion" className="font-semibold text-accent hover:underline">
                Connectez-vous
              </Link>{' '}
              et enregistrez votre CV pour comparer vos compétences aux mots-clés de cette offre.
            </>
          )}
        </div>
      )}

      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink">
            {hasCv ? 'Votre CV face à cette offre' : 'Mots-clés de l’offre'}
          </h3>
          {hasCv && (
            <p className="text-xs text-muted">
              {diagnostic.matched_count} présent{diagnostic.matched_count > 1 ? 's' : ''} ·{' '}
              {diagnostic.missing_count} à renforcer sur {diagnostic.keywords_count} mot
              {diagnostic.keywords_count > 1 ? 's' : ''}-clé{diagnostic.keywords_count > 1 ? 's' : ''}
            </p>
          )}
        </div>
        {hasCv && diagnostic.keywords_count > 0 && (
          <div className="mt-3">
            <div className="flex items-center justify-between gap-3 text-xs font-semibold">
              <span className="text-ink-soft">Correspondance avec l’offre</span>
              <span className="text-accent">{diagnostic.score} %</span>
            </div>
            <div
              className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink/[0.06]"
              role="progressbar"
              aria-label="Correspondance du CV avec l’offre"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={diagnostic.score}
            >
              <div
                className="h-full rounded-full transition-[width] duration-700 ease-out"
                style={{
                  width: `${diagnostic.score > 0 ? Math.max(3, diagnostic.score) : 0}%`,
                  backgroundImage: 'var(--grad-brand)',
                }}
              />
            </div>
          </div>
        )}
        {hasCv && diagnostic.matched.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Présents dans votre CV
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {diagnostic.matched.map((word) => (
                <span
                  key={word}
                  className="rounded-full border border-accent/20 bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent"
                >
                  {word}
                </span>
              ))}
            </div>
          </div>
        )}
        {diagnostic.missing.length > 0 && (
          <div className="mt-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {hasCv ? 'À mettre en avant ou à renforcer' : 'Compétences et termes attendus'}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {diagnostic.missing.map((word) => (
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
        {diagnostic.keywords_count === 0 && (
          <p className="mt-2 text-sm text-muted">
            Cette offre contient peu de détails exploitables. Consultez l’annonce sur la source pour
            préparer votre candidature.
          </p>
        )}
      </div>

      <div>
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink">Checklist des pièces</h3>
          <p className="text-xs text-muted">
            {checkedCount}/{data.checklist.length} prêtes
          </p>
        </div>
        <ul className="mt-3 space-y-2.5">
          {data.checklist.map((item) => (
            <li key={item.key} className="flex items-start gap-2.5">
              <input
                id={`prep-${jobId}-${item.key}`}
                type="checkbox"
                checked={Boolean(checked[item.key])}
                onChange={(e) => setChecked((prev) => ({ ...prev, [item.key]: e.target.checked }))}
                className="mt-1 h-4 w-4 accent-[var(--color-accent,#1f513f)]"
              />
              <label htmlFor={`prep-${jobId}-${item.key}`} className="text-sm leading-5">
                <span className="font-medium text-ink">{item.label}</span>
                <span className="block text-xs leading-5 text-muted">{item.hint}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-ink">Modèle de lettre de motivation</h3>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setLetter(data.letter)}
              className="btn-ghost !px-2 !py-1 text-xs"
            >
              <RefreshCcw className="h-3.5 w-3.5" /> Réinitialiser
            </button>
            <button type="button" onClick={() => void copyLetter()} className="btn-secondary !py-1.5 text-xs">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copié' : 'Copier la lettre'}
            </button>
          </div>
        </div>
        <p className="mt-1 text-xs text-muted">
          Modèle pré-rempli à adapter : personnalisez-le librement avant de l’envoyer.
        </p>
        <textarea
          value={letter}
          onChange={(e) => setLetter(e.target.value)}
          rows={12}
          className="input mt-3 resize-y font-sans text-sm leading-6"
          aria-label="Lettre de motivation"
        />
      </div>
    </div>
  )
}
