import { useEffect, useState } from 'react'

type JobListing = {
  id: number
  title: string
  company: string | null
  location: string | null
  job_type: string
  category: string | null
  summary: string | null
  source_url: string
  published_at: string | null
  deadline_at: string | null
  source?: { id: number; name: string }
}

type JobsResponse = {
  jobs: {
    data: JobListing[]
    current_page: number
    last_page: number
    total: number
  }
  locations: string[]
}

const FAV_KEY = 'togojobs_favorites'

export function App() {
  const [jobs, setJobs] = useState<JobListing[]>([])
  const [locations, setLocations] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [q, setQ] = useState('')
  const [jobType, setJobType] = useState('')
  const [location, setLocation] = useState('')
  const [page, setPage] = useState(1)
  const [lastPage, setLastPage] = useState(1)

  const [onlyFavorites, setOnlyFavorites] = useState(false)
  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
    } catch {
      return []
    }
  })
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null)

  const apiBaseUrl = import.meta.env.VITE_API_URL ?? ''

  const fetchJobs = async (targetPage = page) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (jobType) params.set('job_type', jobType)
      if (location) params.set('location', location)
      params.set('page', String(targetPage))

      const res = await fetch(`${apiBaseUrl}/api/jobs?${params.toString()}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as JobsResponse
      setJobs(data.jobs.data)
      setLastPage(data.jobs.last_page)
      setLocations(data.locations)
    } catch {
      setError("Impossible de charger les offres. Vérifiez que le backend Laravel tourne sur le port 8010.")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs(page)
  }, [page, jobType, location])

  const toggleFavorite = (id: number) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id]
    setFavorites(next)
    localStorage.setItem(FAV_KEY, JSON.stringify(next))
  }

  const displayedJobs = onlyFavorites
    ? jobs.filter((job) => favorites.includes(job.id))
    : jobs

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-emerald-700 text-white shadow-sm sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setQ('')
              setJobType('')
              setLocation('')
              setOnlyFavorites(false)
              setPage(1)
            }}
            className="text-xl font-bold tracking-tight"
          >
            Togo<span className="text-amber-300">Jobs</span>
          </button>

          <nav className="flex items-center gap-4 text-sm font-medium">
            <button
              type="button"
              onClick={() => {
                setJobType(jobType === 'Stage' ? '' : 'Stage')
                setPage(1)
              }}
              className={`hover:text-amber-200 ${jobType === 'Stage' ? 'text-amber-300 underline' : ''}`}
            >
              Stages
            </button>
            <button
              type="button"
              onClick={() => setOnlyFavorites(!onlyFavorites)}
              className="hover:text-amber-200 flex items-center gap-1"
            >
              <span>Favoris</span>
              <span className="bg-amber-400 text-slate-900 text-xs font-bold px-1.5 py-0.5 rounded-full">
                {favorites.length}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6">
        <section className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900 mb-1">
            Offres d'emploi & Stages au Togo
          </h1>
          <p className="text-sm text-slate-600">
            Toutes les opportunités agrégées en un seul endroit.
          </p>
        </section>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            setPage(1)
            fetchJobs(1)
          }}
          className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 mb-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
        >
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Mot-clé, poste, entreprise..."
            className="lg:col-span-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />

          <select
            value={jobType}
            onChange={(e) => {
              setJobType(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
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
            onChange={(e) => {
              setLocation(e.target.value)
              setPage(1)
            }}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="">Toutes les villes</option>
            {locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <button
            type="submit"
            className="bg-emerald-700 hover:bg-emerald-800 text-white font-medium text-sm px-4 py-2 rounded-lg transition"
          >
            Filtrer
          </button>
        </form>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-12 text-slate-500 text-sm">Chargement des offres...</div>
        ) : displayedJobs.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500">
            Aucune offre ne correspond à vos critères pour le moment.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {displayedJobs.map((job) => {
                const isFav = favorites.includes(job.id)
                return (
                  <article
                    key={job.id}
                    className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span
                          className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                            job.job_type === 'Stage'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {job.job_type}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFavorite(job.id)}
                          className={`text-xs px-2 py-0.5 rounded border ${
                            isFav
                              ? 'text-amber-600 border-amber-400 bg-amber-50'
                              : 'text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {isFav ? '★ Sauvegardé' : '☆ Favori'}
                        </button>
                      </div>

                      <h2
                        onClick={() => setSelectedJob(job)}
                        className="text-base font-semibold text-slate-900 mb-1 cursor-pointer hover:text-emerald-700"
                      >
                        {job.title}
                      </h2>

                      <p className="text-sm text-slate-600 mb-2">
                        {job.company ?? 'Entreprise confidentielle'} • {job.location ?? 'Togo'}
                      </p>

                      {job.summary && (
                        <p className="text-xs text-slate-500 line-clamp-2 mb-3">{job.summary}</p>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                      <span>
                        {job.deadline_at
                          ? `Expire le ${new Date(job.deadline_at).toLocaleDateString('fr-FR')}`
                          : 'Offre active'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="text-emerald-700 font-medium hover:underline"
                      >
                        Voir l'aperçu →
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>

            {lastPage > 1 && (
              <div className="flex justify-center gap-2 mt-6">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 bg-white"
                >
                  Précédent
                </button>
                <span className="px-3 py-1.5 text-sm text-slate-600">
                  Page {page} / {lastPage}
                </span>
                <button
                  type="button"
                  disabled={page >= lastPage}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 text-sm border rounded-lg disabled:opacity-40 bg-white"
                >
                  Suivant
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {selectedJob && (
        <div className="fixed inset-0 bg-black/50 z-30 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {selectedJob.job_type}
              </span>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">{selectedJob.title}</h2>
            <p className="text-sm text-slate-600 mb-4">
              {selectedJob.company ?? 'Entreprise confidentielle'} • {selectedJob.location ?? 'Togo'}
            </p>
            <p className="text-sm text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-100 mb-6">
              {selectedJob.summary || 'Consultez les détails complets directement sur le site source.'}
            </p>
            <a
              href={selectedJob.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-center w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-sm px-6 py-3 rounded-lg transition"
            >
              Voir l'offre / Postuler sur {selectedJob.source?.name ?? 'la source'} ↗
            </a>
          </div>
        </div>
      )}

      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        TogoJobs &copy; {new Date().getFullYear()} — Agrégateur d'offres d'emploi et de stages au Togo.
      </footer>
    </div>
  )
}

export default App
