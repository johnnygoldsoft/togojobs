import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bookmark, Search } from 'lucide-react'
import { JobCard } from '../components/JobCard'
import { Pagination } from '../components/Pagination'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applySeo } from '../lib/seo'
import type { JobsResponse } from '../lib/types'

export function Jobs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { favorites, cvScores, clearCvScores } = useAuth()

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

  useEffect(() => {
    setQInput(q)
  }, [q])

  useEffect(() => {
    applySeo({
      title: 'Offres d’emploi et stages au Togo — TogoJobs',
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

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Explorer</p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Offres d’emploi et stages
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          {data ? `${data.jobs.total} offre${data.jobs.total > 1 ? 's' : ''} disponible${data.jobs.total > 1 ? 's' : ''}` : 'Chargement…'} au Togo, mises à jour régulièrement.
        </p>
      </div>

      {/* Search & filters */}
      <form onSubmit={handleSearch} className="card mt-8 grid grid-cols-1 gap-3 p-4 lg:grid-cols-12">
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
        <button type="submit" className="btn-primary lg:col-span-1">
          Filtrer
        </button>
      </form>

      {/* Category navigation */}
      <div className="mt-6 flex flex-col gap-3 border-b border-line sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-6 gap-y-1">
          <button
            type="button"
            onClick={() => updateParams({ category: null })}
            className={`border-b-2 pb-2 text-sm font-medium transition ${
              !category ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            Tous les domaines
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => updateParams({ category: cat })}
              className={`border-b-2 pb-2 text-sm font-medium transition ${
                category === cat ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setOnlyFavorites((v) => !v)}
          className={`mb-1 inline-flex items-center gap-1.5 pb-1 text-sm font-medium transition ${
            onlyFavorites ? 'text-accent' : 'text-muted hover:text-ink'
          }`}
        >
          <Bookmark className={`h-4 w-4 ${onlyFavorites ? 'fill-current' : ''}`} />
          {onlyFavorites ? 'Afficher toutes les offres' : `Mes favoris (${favorites.length})`}
        </button>
      </div>

      {cvScores && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>
            {sort === 'relevance'
              ? 'Offres classées par pertinence selon votre CV enregistré.'
              : 'Votre CV est analysé : activez le tri « Pertinence (CV) » ci-dessus.'}
          </span>
          <button type="button" onClick={clearCvScores} className="font-medium text-ink underline-offset-4 hover:underline">
            Retirer le tri CV
          </button>
        </div>
      )}

      {error && <p className="card mt-6 p-5 text-sm text-danger">{error}</p>}

      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="card h-44 animate-pulse bg-black/[0.02]" />
            ))}
          </div>
        ) : displayedJobs.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="font-medium text-ink">Aucune offre ne correspond à vos critères.</p>
            <button
              type="button"
              onClick={() => {
                setOnlyFavorites(false)
                setSearchParams(new URLSearchParams())
              }}
              className="mt-3 text-sm font-semibold text-accent hover:underline"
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
  )
}
