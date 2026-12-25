import { useEffect, useState } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import {
  Bookmark,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Layers,
  MapPin,
  Rss,
  Search,
  Share2,
  Shield,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react'
import { AdminModal, AuthModal, type AuthUser, ProfileModal } from './SaasModals'
import { ArticlesSection } from './ArticlesSection'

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
  categories: string[]
}

const FAV_KEY = 'togojobs_favorites'

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80'

export function App() {
  const [jobs, setJobs] = useState<JobListing[]>([])
  const [locations, setLocations] = useState<string[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [totalJobs, setTotalJobs] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [q, setQ] = useState('')
  const [jobType, setJobType] = useState('')
  const [category, setCategory] = useState('')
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
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [cvScores, setCvScores] = useState<Record<number, number> | null>(null)
  const [cvKeywords, setCvKeywords] = useState<string[]>([])
  const [cvLoading, setCvLoading] = useState(false)

  const [token, setToken] = useState<string | null>(() => localStorage.getItem('togojobs_token'))
  const [user, setUser] = useState<AuthUser | null>(null)
  const [authOpen, setAuthOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [adminOpen, setAdminOpen] = useState(false)
  const [activeView, setActiveView] = useState<'jobs' | 'articles'>('jobs')

  const apiBaseUrl = import.meta.env.VITE_API_URL ?? ''

  useEffect(() => {
    fetch(`${apiBaseUrl}/api/settings/public`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const s = d?.settings
        if (!s) return
        if (s.meta_title) document.title = s.meta_title
        if (s.meta_description) {
          let meta = document.querySelector('meta[name="description"]')
          if (!meta) {
            meta = document.createElement('meta')
            meta.setAttribute('name', 'description')
            document.head.appendChild(meta)
          }
          meta.setAttribute('content', s.meta_description)
        }
      })
  }, [apiBaseUrl])

  useEffect(() => {
    if (!token) return
    fetch(`${apiBaseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setUser(data.user)
        if (Array.isArray(data.favorite_ids)) setFavorites(data.favorite_ids)
        if (data.user?.cv_path) {
          fetch(`${apiBaseUrl}/api/profile/matches`, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
          })
            .then((mr) => (mr.ok ? mr.json() : null))
            .then((m) => m && setCvScores(m.scores))
        }
      })
      .catch(() => {
        localStorage.removeItem('togojobs_token')
        setToken(null)
        setUser(null)
      })
  }, [token])

  const handleCvUpload = async (file: File) => {
    setCvLoading(true)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      const res = await fetch(`${apiBaseUrl}/api/cv/match`, {
        method: 'POST',
        body: formData,
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as {
        top_keywords: string[]
        scores: Record<number, number>
      }
      setCvScores(data.scores)
      setCvKeywords(data.top_keywords)
    } catch {
      setError("Impossible d'analyser le CV PDF. Vérifiez que le fichier est un PDF valide (< 5 Mo).")
    } finally {
      setCvLoading(false)
    }
  }

  const getShareUrl = (job: JobListing) => {
    const url = new URL(window.location.href)
    url.searchParams.set('job', String(job.id))
    return url.toString()
  }

  const handleShare = async (job: JobListing) => {
    const shareUrl = getShareUrl(job)
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${job.title} — TogoJobs`,
          text: `${job.title} (${job.job_type}) sur TogoJobs`,
          url: shareUrl,
        })
        return
      } catch {
        // Fallback to copy
      }
    }
    await navigator.clipboard.writeText(shareUrl)
    setCopiedId(job.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const apiBaseUrl = import.meta.env.VITE_API_URL ?? ''

  const fetchJobs = async (targetPage = page) => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (q.trim()) params.set('q', q.trim())
      if (jobType) params.set('job_type', jobType)
      if (category) params.set('category', category)
      if (location) params.set('location', location)
      params.set('page', String(targetPage))

      const res = await fetch(`${apiBaseUrl}/api/jobs?${params.toString()}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = (await res.json()) as JobsResponse
      setJobs(data.jobs.data)
      setLastPage(data.jobs.last_page)
      setTotalJobs(data.jobs.total)
      setLocations(data.locations)
      setCategories(data.categories ?? [])
    } catch {
      setError(
        "Impossible de charger les offres. Vérifiez que le backend Laravel tourne sur le port 8010."
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchJobs(page)
  }, [page, jobType, category, location])

  useEffect(() => {
    const jobParam = new URLSearchParams(window.location.search).get('job')
    if (jobParam && jobs.length > 0 && !selectedJob) {
      const found = jobs.find((j) => String(j.id) === jobParam)
      if (found) setSelectedJob(found)
    }
  }, [jobs])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedJob(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const toggleFavorite = (id: number) => {
    const next = favorites.includes(id)
      ? favorites.filter((f) => f !== id)
      : [...favorites, id]
    setFavorites(next)
    localStorage.setItem(FAV_KEY, JSON.stringify(next))
  }

  const displayedJobs = (
    onlyFavorites ? jobs.filter((job) => favorites.includes(job.id)) : [...jobs]
  ).sort((a, b) => {
    if (!cvScores) return 0
    return (cvScores[b.id] ?? 0) - (cvScores[a.id] ?? 0)
  })

  return (
    <MotionConfig reducedMotion="user">
      <div
        className="min-h-screen bg-slate-50 text-slate-900 flex flex-col selection:bg-indigo-100 selection:text-indigo-900"
        style={{ fontFamily: "'Inter', sans-serif" }}
      >
        {/* Sticky Glassmorphic Navbar */}
        <header className="sticky top-0 z-30 backdrop-blur-md bg-white/85 border-b border-slate-200/80">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setQ('')
                setJobType('')
                setCategory('')
                setLocation('')
                setOnlyFavorites(false)
                setPage(1)
              }}
              className="flex items-center gap-2.5 text-left group focus:outline-none"
            >
              <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm group-hover:bg-indigo-700 transition">
                <Briefcase className="w-4 h-4" />
              </span>
              <span
                className="text-xl font-extrabold tracking-tight text-slate-900"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Togo<span className="text-indigo-600">Jobs</span>
              </span>
            </button>

            <nav className="flex items-center gap-2 sm:gap-3 text-sm font-medium">
              <button
                type="button"
                onClick={() => setActiveView('jobs')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  activeView === 'jobs' ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Offres
              </button>
              <button
                type="button"
                onClick={() => setActiveView('articles')}
                className={`px-3 py-1.5 rounded-lg transition ${
                  activeView === 'articles' ? 'bg-slate-100 text-slate-900 font-semibold' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Conseils
              </button>

              <a
                href="http://127.0.0.1:8010/feed"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100 transition"
              >
                <Rss className="w-3.5 h-3.5 text-indigo-600" />
                <span>RSS</span>
              </a>

              <button
                type="button"
                onClick={() => setOnlyFavorites(!onlyFavorites)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition ${
                  onlyFavorites
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Favoris</span>
                <span
                  className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${
                    onlyFavorites
                      ? 'bg-white/20 text-white'
                      : 'bg-indigo-100 text-indigo-800'
                  }`}
                >
                  {favorites.length}
                </span>
              </button>

              {user ? (
                <>
                  {user.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => setAdminOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Admin</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setProfileOpen(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 transition"
                  >
                    <User className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Profil</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition"
                >
                  Connexion
                </button>
              )}
            </nav>
          </div>
        </header>

        {activeView === 'articles' ? (
          <main className="flex-1">
            <ArticlesSection apiBaseUrl={apiBaseUrl} />
          </main>
        ) : (
        <>
        {/* Dark SaaS Hero Section */}
        <section className="relative overflow-hidden bg-slate-950 text-white border-b border-slate-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="lg:col-span-7"
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Agrégateur temps réel • {totalJobs} offres actives</span>
              </div>

              <h1
                className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.15] mb-4"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                Votre carrière au Togo,{' '}
                <span className="text-indigo-400">centralisée et claire.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
                Offres d'emploi et stages d'EmploiTogo, ReliefWeb et des acteurs locaux
                catégorisés automatiquement.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="lg:col-span-5 relative hidden sm:block"
            >
              <div className="relative rounded-2xl overflow-hidden shadow-2xl border border-slate-800 aspect-[16/10]">
                <img
                  src={HERO_IMAGE}
                  alt="Équipe professionnelle au Togo"
                  className="w-full h-full object-cover"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs bg-slate-900/80 backdrop-blur-sm px-3 py-2 rounded-xl border border-slate-700/60">
                  <span className="font-medium">Lomé • Kara • Sokodé</span>
                  <span className="text-indigo-300 font-semibold">Sync auto 4h</span>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Main Content */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
          {/* CV Matching Bar */}
          <div className="bg-indigo-50/80 border border-indigo-200/80 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-indigo-950">
                Matching intelligent par CV (PDF)
              </p>
              <p className="text-xs text-indigo-700">
                {cvScores
                  ? `CV analysé • Mots-clés : ${cvKeywords.slice(0, 6).join(', ')}`
                  : 'Importez votre CV pour trier les offres selon votre profil.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {cvScores && (
                <button
                  type="button"
                  onClick={() => {
                    setCvScores(null)
                    setCvKeywords([])
                  }}
                  className="text-xs font-semibold text-indigo-700 hover:underline px-2 py-1"
                >
                  Réinitialiser
                </button>
              )}
              <label className="cursor-pointer inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition shadow-sm">
                <Upload className="w-3.5 h-3.5" />
                <span>{cvLoading ? 'Analyse...' : 'Importer mon CV (PDF)'}</span>
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) handleCvUpload(file)
                  }}
                />
              </label>
            </div>
          </div>

          {/* Category Chips */}
          {categories.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 mb-5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
                <Layers className="w-3.5 h-3.5" />
                Catégories :
              </span>
              {['', ...categories].map((cat) => {
                const active = category === cat
                return (
                  <button
                    key={cat || 'all'}
                    type="button"
                    onClick={() => {
                      setCategory(cat)
                      setPage(1)
                    }}
                    className={`relative px-3.5 py-1.5 rounded-full text-xs font-semibold transition ${
                      active
                        ? 'text-white'
                        : 'text-slate-600 bg-white border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="activeCategoryChip"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                        className="absolute inset-0 bg-indigo-600 rounded-full -z-0"
                      />
                    )}
                    <span className="relative z-10">{cat || 'Toutes'}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Search & Filter Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              setPage(1)
              fetchJobs(1)
            }}
            className="bg-white p-3 sm:p-4 rounded-2xl shadow-sm border border-slate-200 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
          >
            <div className="lg:col-span-5 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Mot-clé, poste, entreprise..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent"
              />
            </div>

            <div className="lg:col-span-3 relative">
              <Briefcase className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={jobType}
                onChange={(e) => {
                  setJobType(e.target.value)
                  setPage(1)
                }}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="">Tous les contrats</option>
                {['Stage', 'CDI', 'CDD', 'Freelance', 'Autre'].map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2 relative">
              <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value)
                  setPage(1)
                }}
                className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-600"
              >
                <option value="">Toutes villes</option>
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="lg:col-span-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-4 py-2.5 rounded-xl transition shadow-sm"
            >
              Rechercher
            </button>
          </form>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-4 mb-6 text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="h-44 bg-white rounded-2xl border border-slate-200 p-5 animate-pulse"
                />
              ))}
            </div>
          ) : displayedJobs.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
              <p className="text-slate-600 font-medium mb-2">
                Aucune offre ne correspond à vos critères.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQ('')
                  setJobType('')
                  setCategory('')
                  setLocation('')
                  setOnlyFavorites(false)
                  setPage(1)
                }}
                className="text-sm text-indigo-600 font-semibold hover:underline"
              >
                Réinitialiser les filtres
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {displayedJobs.map((job, index) => {
                  const isFav = favorites.includes(job.id)
                  return (
                    <motion.article
                      key={job.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.25) }}
                      whileHover={{ y: -2 }}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                                job.job_type === 'Stage'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-indigo-100 text-indigo-800'
                              }`}
                            >
                              {job.job_type}
                            </span>
                            {job.category && (
                              <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                {job.category}
                              </span>
                            )}
                            {cvScores && cvScores[job.id] !== undefined && (
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                Match {cvScores[job.id]}%
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleShare(job)}
                              aria-label="Partager l'offre"
                              title="Partager"
                              className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition"
                            >
                              {copiedId === job.id ? (
                                <span className="text-[10px] font-bold text-indigo-600 px-1">Copié</span>
                              ) : (
                                <Share2 className="w-4 h-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavorite(job.id)}
                              aria-label="Sauvegarder l'offre"
                              className={`p-1.5 rounded-lg border transition ${
                                isFav
                                  ? 'text-amber-600 border-amber-300 bg-amber-50'
                                  : 'text-slate-400 border-slate-200 hover:text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${isFav ? 'fill-amber-500' : ''}`} />
                            </button>
                          </div>
                        </div>

                        <h2
                          onClick={() => setSelectedJob(job)}
                          className="text-base font-bold text-slate-900 mb-1.5 cursor-pointer hover:text-indigo-600 transition"
                          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                        >
                          {job.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 mb-3">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            {job.company ?? 'Entreprise confidentielle'}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            {job.location ?? 'Togo'}
                          </span>
                        </div>

                        {job.summary && (
                          <p className="text-xs text-slate-500 line-clamp-2 mb-4 leading-relaxed">
                            {job.summary}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 pt-3 border-t border-slate-100">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          {job.deadline_at
                            ? `Expire le ${new Date(job.deadline_at).toLocaleDateString('fr-FR')}`
                            : job.published_at
                              ? `Publié le ${new Date(job.published_at).toLocaleDateString('fr-FR')}`
                              : 'Offre active'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSelectedJob(job)}
                          className="text-indigo-600 font-semibold hover:underline"
                        >
                          Voir l'aperçu →
                        </button>
                      </div>
                    </motion.article>
                  )
                })}
              </div>

              {lastPage > 1 && (
                <div className="flex items-center justify-center gap-3 mt-8">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl disabled:opacity-40 bg-white hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Précédent
                  </button>
                  <span className="text-sm font-medium text-slate-600">
                    Page {page} / {lastPage}
                  </span>
                  <button
                    type="button"
                    disabled={page >= lastPage}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 px-3.5 py-2 text-sm font-medium border border-slate-200 rounded-xl disabled:opacity-40 bg-white hover:bg-slate-50"
                  >
                    Suivant
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </main>

        {/* Accessible Modal */}
        <AnimatePresence>
          {selectedJob && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedJob(null)}
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.2 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-indigo-100 text-indigo-800">
                      {selectedJob.job_type}
                    </span>
                    {selectedJob.category && (
                      <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                        {selectedJob.category}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    aria-label="Fermer"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <h2
                  className="text-xl font-bold text-slate-900 mb-2"
                  style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                >
                  {selectedJob.title}
                </h2>

                <div className="flex flex-wrap gap-3 text-sm text-slate-600 mb-5">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-slate-400" />
                    {selectedJob.company ?? 'Entreprise confidentielle'}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    {selectedJob.location ?? 'Togo'}
                  </span>
                </div>

                <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-xl border border-slate-100 mb-6 leading-relaxed">
                  {selectedJob.summary ||
                    'Consultez les détails complets directement sur le site source.'}
                </div>

                <div className="flex flex-wrap items-center gap-2 mb-4">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(selectedJob.title + ' - ' + getShareUrl(selectedJob))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(getShareUrl(selectedJob))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition"
                  >
                    LinkedIn
                  </a>
                  <button
                    type="button"
                    onClick={() => handleShare(selectedJob)}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition"
                  >
                    {copiedId === selectedJob.id ? 'Lien copié !' : 'Copier le lien'}
                  </button>
                </div>

                <a
                  href={selectedJob.source_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-6 py-3 rounded-xl transition shadow-sm"
                >
                  <span>
                    Voir l'offre / Postuler sur {selectedJob.source?.name ?? 'la source'}
                  </span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </>
        )}

        <AuthModal
          open={authOpen}
          onClose={() => setAuthOpen(false)}
          apiBaseUrl={apiBaseUrl}
          onSuccess={(u, t) => {
            localStorage.setItem('togojobs_token', t)
            setToken(t)
            setUser(u)
          }}
        />

        {user && token && (
          <ProfileModal
            open={profileOpen}
            onClose={() => setProfileOpen(false)}
            user={user}
            token={token}
            apiBaseUrl={apiBaseUrl}
            onUserUpdate={setUser}
            onMatchesLoaded={setCvScores}
            onLogout={() => {
              localStorage.removeItem('togojobs_token')
              setToken(null)
              setUser(null)
              setCvScores(null)
            }}
          />
        )}

        {user?.role === 'admin' && token && (
          <AdminModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            token={token}
            apiBaseUrl={apiBaseUrl}
          />
        )}

        <footer className="bg-white border-t border-slate-200 py-5 text-center text-xs text-slate-500">
          TogoJobs &copy; {new Date().getFullYear()} — Agrégateur d'offres d'emploi et de stages au Togo.
        </footer>
      </div>
    </MotionConfig>
  )
}

export default App
