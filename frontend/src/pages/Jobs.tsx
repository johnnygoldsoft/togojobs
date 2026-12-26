import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Bell, Bookmark, Briefcase, FileText, Search, Sparkles } from 'lucide-react'
import { JobCard } from '../components/JobCard'
import { Pagination } from '../components/Pagination'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
import type { JobsResponse, SavedSearch } from '../lib/types'

export function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { favorites, cvScores, clearCvScores, user } = useAuth()

  const q = searchParams.get('q') ?? ''
  const jobType = searchParams.get('job_type') ?? ''
  const location = searchParams.get('location') ?? ''
  const category = searchParams.get('category') ?? ''
  const sort = searchParams.get('sort') ?? 'recent'
  const page = Math.max(1, Number(searchParams.get('page') ?? '1') || 1)

  const [qInput, setQInput] = useState(q)
  const [data, setData] = useState<JobsResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [onlyFavorites, setOnlyFavorites] = useState(false)

  const [alertOpen, setAlertOpen] = useState(false)
  const [alertLabel, setAlertLabel] = useState('')
  const [alertFrequency, setAlertFrequency] = useState<'daily' | 'weekly'>('daily')
  const [alertSaving, setAlertSaving] = useState(false)
  const [alertMsg, setAlertMsg] = useState<string | null>(null)
  const [alertError, setAlertError] = useState<string | null>(null)

  useEffect(() => {
    setQInput(q)
  }, [q])

  useEffect(() => {
    applySeo({
      title: `Offres d’emploi et stages au Togo — ${getSiteName()}`,
      description:
        'Parcourez les offres d’emploi et de stages au Togo : filtrez par contrat, ville et domaine.',
      url: window.location.href,
    })
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)

    const params = new URLSearchParams()
    if (q) params.set('q', q)
    if (jobType) params.set('job_type', jobType)
    if (location) params.set('location', location)
    if (category) params.set('category', category)
    if (sort === 'deadline') params.set('sort', 'deadline')
    if (sort === 'relevance') params.set('sort', 'relevance')
    params.set('page', String(page))

    api<JobsResponse>(`/api/jobs?${params.toString()}`)
      .then((res) => {
        if (active) setData(res)
      })
      .catch(() => {
        if (active) setError('Impossible de charger les offres pour le moment.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [q, jobType, location, category, sort, page])

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === '') next.delete(key)
      else next.set(key, value)
    })
    if (resetPage) next.delete('page')
    setSearchParams(next)
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    const value = qInput.trim()
    updateParams({ q: value || null })
    if (value) trackEvent('job_search', { metadata: { q: value } })
  }

  const displayedJobs = useMemo(() => {
    let list = data?.jobs.data ?? []
    if (onlyFavorites) list = list.filter((job) => favorites.includes(job.id))
    if (sort === 'relevance' && cvScores) {
      list = [...list].sort((a, b) => (cvScores[b.id] ?? 0) - (cvScores[a.id] ?? 0))
    }
    return list
  }, [data, onlyFavorites, favorites, sort, cvScores])

  const categories = data?.categories ?? []
  const locations = data?.locations ?? []
  const hasCriteria = Boolean(q || jobType || location || category)
  const strongMatches = cvScores
    ? Object.values(cvScores).filter((score) => score >= 50).length
    : 0

  const createAlert = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!hasCriteria) return
    setAlertSaving(true)
    setAlertMsg(null)
    setAlertError(null)
    try {
      const res = await api<{ saved_search: SavedSearch; already_exists: boolean; message: string }>(
        '/api/saved-searches',
        {
          method: 'POST',
          body: {
            label: alertLabel.trim() || null,
            q: q || null,
            job_type: jobType || null,
            location: location || null,
            category: category || null,
            frequency: alertFrequency,
          },
        }
      )
      setAlertMsg(res.message)
      setAlertOpen(false)
      setAlertLabel('')
    } catch (err) {
      setAlertError(err instanceof Error ? err.message : 'Impossible de créer l’alerte.')
    } finally {
      setAlertSaving(false)
    }
  }

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-hero-mesh">
        <div className="pointer-events-none absolute inset-0 bg-grid-ink opacity-60" aria-hidden="true" />
        <div className="container-page relative py-10 sm:py-14">
          <p className="eyebrow">
            <Briefcase className="h-3.5 w-3.5" /> Explorer
          </p>
          <div className="mt-3 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-[2.6rem] lg:leading-[1.1]">
                Offres d’emploi et{' '}
                <span className="font-serif text-[1.08em] font-normal italic text-gradient">stages</span>
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted sm:text-base">
                {data
                  ? `${data.jobs.total} offre${data.jobs.total > 1 ? 's' : ''} disponible${data.jobs.total > 1 ? 's' : ''}`
                  : 'Chargement…'}{' '}
                au Togo, mises à jour régulièrement.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="chip">
                <span className="h-1.5 w-1.5 rounded-full bg-teal" /> Collecte automatique
              </span>
              <span className="chip">
                <span className="h-1.5 w-1.5 rounded-full bg-gold" /> Annonces vérifiées
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        {/* Search & filters */}
        <form onSubmit={handleSearch} className="card grid grid-cols-1 gap-3 p-4 lg:grid-cols-12">
          <div className="relative lg:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={qInput}
              onChange={(e) => setQInput(e.target.value)}
              placeholder="Mot-clé, poste, entreprise…"
              className="input !pl-10"
              aria-label="Recherche"
            />
          </div>
          <select
            value={jobType}
            onChange={(e) => updateParams({ job_type: e.target.value || null })}
            className="input lg:col-span-2"
            aria-label="Type de contrat"
          >
            <option value="">Tous les contrats</option>
            {['Stage', 'CDI', 'CDD', 'Freelance', 'Autre'].map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <select
            value={location}
            onChange={(e) => updateParams({ location: e.target.value || null })}
            className="input lg:col-span-2"
            aria-label="Ville"
          >
            <option value="">Toutes les villes</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => updateParams({ sort: e.target.value === 'recent' ? null : e.target.value })}
            className="input lg:col-span-2"
            aria-label="Trier"
          >
            <option value="recent">Plus récentes</option>
            <option value="deadline">Date limite proche</option>
            {cvScores && <option value="relevance">Pertinence (CV)</option>}
          </select>
          <button type="submit" className="btn-accent lg:col-span-1">
            Filtrer
          </button>
        </form>

        <div className="mt-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <p className="text-sm text-muted">
            Une recherche que vous refaites souvent ? Recevez les nouvelles offres par e-mail.
          </p>
          {user ? (
            <button
              type="button"
              onClick={() => {
                setAlertOpen((v) => !v)
                setAlertMsg(null)
                setAlertError(null)
              }}
              className="btn-secondary !py-2 text-sm"
            >
              <Bell className="h-4 w-4" />
              {alertOpen ? 'Fermer' : 'Créer une alerte pour cette recherche'}
            </button>
          ) : (
            <Link to="/connexion" className="text-sm font-semibold text-accent hover:underline">
              Se connecter pour créer une alerte
            </Link>
          )}
        </div>

        {alertMsg && (
          <p className="mt-4 rounded-xl bg-accent-soft p-3 text-sm text-accent">
            {alertMsg}{' '}
            <Link to="/mon-espace/alertes" className="font-semibold underline">
              Gérer mes alertes
            </Link>
          </p>
        )}
        {alertError && (
          <p className="mt-4 rounded-xl bg-danger/5 p-3 text-sm text-danger">{alertError}</p>
        )}

        {alertOpen && user && (
          <form onSubmit={createAlert} className="card mt-4 space-y-4 p-5">
            <div>
              <h2 className="font-display text-lg font-bold text-ink">Votre alerte e-mail</h2>
              <p className="mt-1 text-sm text-muted">
                Critères actuels :{' '}
                <span className="font-medium text-ink-soft">
                  {[q && `« ${q} »`, jobType, location, category].filter(Boolean).join(' · ') ||
                    'aucun critère sélectionné'}
                </span>
              </p>
            </div>
            {!hasCriteria && (
              <p className="rounded-xl bg-paper p-3 text-sm text-muted">
                Saisissez un mot-clé ou choisissez un contrat, une ville ou un domaine pour créer une
                alerte.
              </p>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="alert-label" className="label">
                  Nom de l’alerte (optionnel)
                </label>
                <input
                  id="alert-label"
                  type="text"
                  value={alertLabel}
                  onChange={(e) => setAlertLabel(e.target.value)}
                  className="input"
                  placeholder="Ex. : Développeur Laravel Lomé"
                />
              </div>
              <div>
                <label htmlFor="alert-frequency" className="label">
                  Fréquence
                </label>
                <select
                  id="alert-frequency"
                  value={alertFrequency}
                  onChange={(e) => setAlertFrequency(e.target.value as 'daily' | 'weekly')}
                  className="input"
                >
                  <option value="daily">Quotidienne</option>
                  <option value="weekly">Hebdomadaire</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={alertSaving || !hasCriteria} className="btn-primary">
                {alertSaving ? 'Création…' : 'Activer l’alerte'}
              </button>
              <Link to="/mon-espace/alertes" className="text-sm font-medium text-muted hover:text-ink">
                Voir mes alertes
              </Link>
            </div>
          </form>
        )}

        {/* Category navigation */}
        <div className="mt-6 flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => updateParams({ category: null })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                !category
                  ? 'bg-ink text-white shadow-[var(--shadow-sm)]'
                  : 'border border-line bg-surface text-ink-soft hover:border-accent/35 hover:text-ink'
              }`}
            >
              Tous les domaines
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => updateParams({ category: cat })}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  category === cat
                    ? 'bg-ink text-white shadow-[var(--shadow-sm)]'
                    : 'border border-line bg-surface text-ink-soft hover:border-accent/35 hover:text-ink'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border px-3.5 py-1.5 text-sm font-medium transition sm:self-auto ${
              onlyFavorites
                ? 'border-gold/40 bg-gold-soft text-gold'
                : 'border-line bg-surface text-muted hover:border-accent/35 hover:text-ink'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${onlyFavorites ? 'fill-current' : ''}`} />
            {onlyFavorites ? 'Afficher toutes les offres' : `Mes favoris (${favorites.length})`}
          </button>
        </div>

        {cvScores ? (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-accent/20 bg-accent-soft/60 p-4 sm:flex-row sm:items-center">
            <p className="flex items-start gap-2.5 text-sm leading-6 text-ink-soft sm:items-center">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mt-0" aria-hidden="true" />
              <span>
                <span className="font-semibold text-ink">Score de correspondance affiché sur chaque offre</span>{' '}
                selon votre CV · {Object.keys(cvScores).length} offres analysées · {strongMatches} avec un
                bon match (≥ 50 %).
                {sort !== 'relevance' && (
                  <>
                    {' '}
                    <button
                      type="button"
                      onClick={() => updateParams({ sort: 'relevance' })}
                      className="font-semibold text-accent underline underline-offset-4 hover:text-accent-hover"
                    >
                      Trier par pertinence
                    </button>
                  </>
                )}
              </span>
            </p>
            <button
              type="button"
              onClick={clearCvScores}
              className="shrink-0 text-sm font-medium text-ink underline-offset-4 hover:underline"
            >
              Masquer les scores
            </button>
          </div>
        ) : user ? (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-2xl border border-dashed border-line-strong bg-surface p-4 sm:flex-row sm:items-center">
            <p className="flex items-start gap-2.5 text-sm leading-6 text-ink-soft sm:items-center">
              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-accent sm:mt-0" aria-hidden="true" />
              Importez votre CV pour afficher votre score de correspondance sur chaque offre et trier
              les offres par pertinence.
            </p>
            <Link
              to="/profil?tab=preparation"
              className="btn-accent shrink-0 !py-2 text-sm"
            >
              Analyser mon CV
            </Link>
          </div>
        ) : null}

        {error && <p className="card mt-6 p-5 text-sm text-danger">{error}</p>}

        <div className="mt-8">
          {loading ? (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="skeleton h-48" />
              ))}
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="card p-12 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <Search className="h-5 w-5" />
              </span>
              <p className="mt-4 font-display text-lg font-bold text-ink">
                Aucune offre ne correspond à vos critères.
              </p>
              <p className="mt-1 text-sm text-muted">
                Essayez un autre mot-clé ou élargissez vos filtres.
              </p>
              <button
                type="button"
                onClick={() => {
                  setOnlyFavorites(false)
                  setSearchParams(new URLSearchParams())
                }}
                className="btn-accent mt-5 !py-2 text-sm"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {displayedJobs.map((job) => (
                  <JobCard key={job.id} job={job} />
                ))}
              </div>
              {!onlyFavorites && data && (
                <Pagination
                  page={data.jobs.current_page}
                  lastPage={data.jobs.last_page}
                  onChange={(p) => updateParams({ page: String(p) }, false)}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
