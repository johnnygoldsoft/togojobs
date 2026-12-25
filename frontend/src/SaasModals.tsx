import { useEffect, useState } from 'react'
import { CheckCircle2, LogOut, Play, Plus, Shield, Trash2, Upload, User, X } from 'lucide-react'

export type AuthUser = {
  id: number
  name: string
  email: string
  role: 'user' | 'admin'
  cv_path: string | null
  cv_keywords: string[] | null
}

type AdminStats = {
  users_count: number
  active_jobs_count: number
  sources_count: number
  sources: {
    id: number
    name: string
    base_url: string
    scraper_type: string
    is_active: boolean
    job_listings_count: number
  }[]
  logs: {
    id: number
    status: string
    items_found: number
    items_created: number
    executed_at: string
    source?: { name: string }
  }[]
}

export function AuthModal({
  open,
  onClose,
  onSuccess,
  apiBaseUrl,
}: {
  open: boolean
  onClose: () => void
  onSuccess: (user: AuthUser, token: string) => void
  apiBaseUrl: string
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const res = await fetch(`${apiBaseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(mode === 'login' ? { email, password } : { name, email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Erreur d’authentification')
      onSuccess(data.user, data.token)
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900">
            {mode === 'login' ? 'Connexion' : 'Créer un compte'}
          </h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && <p className="text-xs text-rose-600 bg-rose-50 p-3 rounded-lg mb-4">{error}</p>}

        <form onSubmit={submit} className="space-y-3">
          {mode === 'register' && (
            <input
              type="text"
              required
              placeholder="Nom complet"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          )}
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm py-2.5 rounded-xl transition"
          >
            {loading ? 'Chargement...' : mode === 'login' ? 'Se connecter' : 'S’inscrire'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-500 mt-4">
          {mode === 'login' ? 'Pas encore de compte ?' : 'Déjà inscrit ?'}{' '}
          <button
            type="button"
            onClick={() => setMode(mode === 'login' ? 'register' : 'login')}
            className="text-indigo-600 font-semibold hover:underline"
          >
            {mode === 'login' ? 'Créer un compte' : 'Se connecter'}
          </button>
        </p>
      </div>
    </div>
  )
}

export function ProfileModal({
  open,
  onClose,
  user,
  token,
  apiBaseUrl,
  onUserUpdate,
  onLogout,
  onMatchesLoaded,
}: {
  open: boolean
  onClose: () => void
  user: AuthUser
  token: string
  apiBaseUrl: string
  onUserUpdate: (u: AuthUser) => void
  onLogout: () => void
  onMatchesLoaded: (scores: Record<number, number>) => void
}) {
  const [loading, setLoading] = useState(false)

  if (!open) return null

  const uploadSavedCv = async (file: File) => {
    setLoading(true)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      const res = await fetch(`${apiBaseUrl}/api/profile/cv`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        body: formData,
      })
      const data = await res.json()
      if (res.ok) {
        onUserUpdate(data.user)
        const matchRes = await fetch(`${apiBaseUrl}/api/profile/matches`, {
          headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        })
        if (matchRes.ok) {
          const m = await matchRes.json()
          onMatchesLoaded(m.scores)
        }
      }
    } finally {
      setLoading(false)
    }
  }

  const deleteSavedCv = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${apiBaseUrl}/api/profile/cv`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      })
      const data = await res.json()
      if (res.ok) onUserUpdate(data.user)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <User className="w-5 h-5 text-indigo-600" />
            <h2 className="text-lg font-bold text-slate-900">Mon Profil</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 rounded-xl p-4 mb-4 border border-slate-100">
          <p className="font-bold text-slate-900 text-sm">{user.name}</p>
          <p className="text-xs text-slate-500">{user.email}</p>
        </div>

        <div className="border border-slate-200 rounded-xl p-4 mb-5">
          <p className="text-sm font-bold text-slate-900 mb-1">Mon CV enregistré (PDF)</p>
          {user.cv_path ? (
            <div className="space-y-2">
              <p className="text-xs text-emerald-700 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-4 h-4" /> CV actif et sauvegardé
              </p>
              {user.cv_keywords && (
                <p className="text-xs text-slate-500">
                  Mots-clés : {user.cv_keywords.slice(0, 6).join(', ')}
                </p>
              )}
              <button
                type="button"
                disabled={loading}
                onClick={deleteSavedCv}
                className="inline-flex items-center gap-1 text-xs text-rose-600 font-semibold hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" /> Supprimer mon CV
              </button>
            </div>
          ) : (
            <label className="cursor-pointer mt-2 inline-flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl">
              <Upload className="w-3.5 h-3.5" />
              <span>{loading ? 'Envoi...' : 'Sauvegarder mon CV (PDF)'}</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) uploadSavedCv(f)
                }}
              />
            </label>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            onLogout()
            onClose()
          }}
          className="w-full inline-flex items-center justify-center gap-2 border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-sm py-2.5 rounded-xl"
        >
          <LogOut className="w-4 h-4" /> Se déconnecter
        </button>
      </div>
    </div>
  )
}

export function AdminModal({
  open,
  onClose,
  token,
  apiBaseUrl,
}: {
  open: boolean
  onClose: () => void
  token: string
  apiBaseUrl: string
}) {
  const [tab, setTab] = useState<'sources' | 'articles' | 'seo'>('sources')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [name, setName] = useState('')
  const [baseUrl, setBaseUrl] = useState('')

  const [articles, setArticles] = useState<{ id: number; title: string; category: string }[]>([])
  const [artTitle, setArtTitle] = useState('')
  const [artCategory, setArtCategory] = useState('Conseils CV')
  const [artContent, setArtContent] = useState('')

  const [seo, setSeo] = useState({
    meta_title: '',
    meta_description: '',
    og_image: '',
    google_analytics_id: '',
    meta_pixel_id: '',
  })
  const [savedMsg, setSavedMsg] = useState<string | null>(null)

  const loadStats = async () => {
    const res = await fetch(`${apiBaseUrl}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (res.ok) setStats(await res.json())
  }

  const loadArticles = async () => {
    const res = await fetch(`${apiBaseUrl}/api/articles`)
    if (res.ok) {
      const d = await res.json()
      setArticles(d.articles?.data ?? [])
    }
  }

  const loadSettings = async () => {
    const res = await fetch(`${apiBaseUrl}/api/admin/settings`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    if (res.ok) {
      const d = await res.json()
      setSeo((prev) => ({ ...prev, ...(d.settings ?? {}) }))
    }
  }

  useEffect(() => {
    if (open) {
      loadStats()
      loadArticles()
      loadSettings()
    }
  }, [open])

  if (!open) return null

  const addSource = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch(`${apiBaseUrl}/api/admin/sources`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ name, base_url: baseUrl, scraper_type: 'rss', is_active: true }),
    })
    if (res.ok) {
      setName('')
      setBaseUrl('')
      loadStats()
    }
  }

  const scrapeNow = async (id: number) => {
    await fetch(`${apiBaseUrl}/api/admin/sources/${id}/scrape`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    loadStats()
  }

  const publishArticle = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch(`${apiBaseUrl}/api/admin/articles`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({ title: artTitle, category: artCategory, content: artContent }),
    })
    if (res.ok) {
      setArtTitle('')
      setArtContent('')
      loadArticles()
    }
  }

  const deleteArticle = async (id: number) => {
    await fetch(`${apiBaseUrl}/api/admin/articles/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    })
    loadArticles()
  }

  const saveSeo = async (e: React.FormEvent) => {
    e.preventDefault()
    const res = await fetch(`${apiBaseUrl}/api/admin/settings`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(seo),
    })
    if (res.ok) {
      setSavedMsg('Paramètres SEO & Analytics enregistrés.')
      setTimeout(() => setSavedMsg(null), 2500)
    }
  }

  return (
    <div onClick={onClose} className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-slate-900" />
            <h2 className="text-lg font-bold text-slate-900">Administration</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-slate-200 mb-5 text-xs font-semibold">
          {(['sources', 'articles', 'seo'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`pb-2.5 px-3 border-b-2 transition ${
                tab === t ? 'border-slate-900 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t === 'sources' ? 'Sources & Scraping' : t === 'articles' ? 'Articles & Blog' : 'Analytics & SEO'}
            </button>
          ))}
        </div>

        {tab === 'sources' && stats && (
          <>
            <div className="grid grid-cols-3 gap-3 mb-5">
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                <p className="text-xl font-bold text-slate-900">{stats.users_count}</p>
                <p className="text-xs text-slate-500">Utilisateurs</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                <p className="text-xl font-bold text-slate-900">{stats.active_jobs_count}</p>
                <p className="text-xs text-slate-500">Offres actives</p>
              </div>
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 text-center">
                <p className="text-xl font-bold text-slate-900">{stats.sources_count}</p>
                <p className="text-xs text-slate-500">Sources</p>
              </div>
            </div>

            <form onSubmit={addSource} className="flex flex-col sm:flex-row gap-2 mb-5">
              <input
                type="text"
                required
                placeholder="Nom source"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <input
                type="url"
                required
                placeholder="URL du flux RSS"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="flex-2 px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
              <button type="submit" className="inline-flex items-center justify-center gap-1 bg-slate-900 text-white text-xs font-semibold px-3 py-2 rounded-xl">
                <Plus className="w-3.5 h-3.5" /> Ajouter
              </button>
            </form>

            <div className="space-y-2">
              {stats.sources.map((s) => (
                <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{s.name}</p>
                    <p className="text-slate-500">{s.job_listings_count} offres • {s.scraper_type}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrapeNow(s.id)}
                    className="inline-flex items-center gap-1 bg-slate-900 text-white px-2.5 py-1.5 rounded-lg font-medium"
                  >
                    <Play className="w-3 h-3" /> Scraper
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'articles' && (
          <div className="space-y-5">
            <form onSubmit={publishArticle} className="space-y-3 bg-slate-50 p-4 rounded-xl border border-slate-200">
              <p className="text-xs font-bold text-slate-900">Publier un article</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  placeholder="Titre de l'article"
                  value={artTitle}
                  onChange={(e) => setArtTitle(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                />
                <select
                  value={artCategory}
                  onChange={(e) => setArtCategory(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {['Conseils CV', 'Entretien', 'Marché du travail', 'Stages'].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Contenu de l'article..."
                value={artContent}
                onChange={(e) => setArtContent(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
              />
              <button type="submit" className="bg-slate-900 text-white text-xs font-semibold px-4 py-2 rounded-xl">
                Publier l'article
              </button>
            </form>

            <div className="space-y-2">
              {articles.map((a) => (
                <div key={a.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{a.title}</p>
                    <p className="text-slate-500">{a.category}</p>
                  </div>
                  <button type="button" onClick={() => deleteArticle(a.id)} className="text-rose-600 hover:underline font-medium">
                    Supprimer
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === 'seo' && (
          <form onSubmit={saveSeo} className="space-y-3">
            {savedMsg && <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg">{savedMsg}</p>}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meta Title (SEO)</label>
              <input
                type="text"
                value={seo.meta_title}
                onChange={(e) => setSeo({ ...seo, meta_title: e.target.value })}
                placeholder="TogoJobs — Emplois et Stages au Togo"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Meta Description</label>
              <textarea
                rows={2}
                value={seo.meta_description}
                onChange={(e) => setSeo({ ...seo, meta_description: e.target.value })}
                placeholder="Trouvez votre prochain emploi ou stage au Togo..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Google Analytics ID (GA4)</label>
                <input
                  type="text"
                  value={seo.google_analytics_id}
                  onChange={(e) => setSeo({ ...seo, google_analytics_id: e.target.value })}
                  placeholder="G-XXXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Meta Pixel ID</label>
                <input
                  type="text"
                  value={seo.meta_pixel_id}
                  onChange={(e) => setSeo({ ...seo, meta_pixel_id: e.target.value })}
                  placeholder="1234567890"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
            </div>
            <button type="submit" className="bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl">
              Enregistrer SEO & Analytics
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
