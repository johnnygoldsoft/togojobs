import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Bell, FileText, ListChecks, ShieldCheck, Sparkles } from 'lucide-react'
import { Brand } from '../components/Layout'
import { useAuth } from '../context/AuthContext'
import { applySeo, getSiteName } from '../lib/seo'

const benefits = [
  { icon: ListChecks, text: 'Suivez chaque candidature et vos relances' },
  { icon: Bell, text: 'Recevez des alertes e-mail sur vos recherches' },
  { icon: FileText, text: 'Préparez votre CV et vos lettres de motivation' },
  { icon: ShieldCheck, text: 'Signalez les offres douteuses en un clic' },
]

export function Login() {
  const { user, loading, login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    applySeo({
      title: `Connexion — ${getSiteName()}`,
      description: `Connectez-vous à votre compte ${getSiteName()} pour suivre vos candidatures, vos alertes et préparer vos entretiens.`,
    })
  }, [])

  if (!loading && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/profil'} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      const loggedUser =
        mode === 'login'
          ? await login(email, password)
          : await register(name, email, password)
      navigate(loggedUser.role === 'admin' ? '/admin' : '/profil')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="card grid overflow-hidden !rounded-3xl lg:grid-cols-12">
        <aside className="relative hidden overflow-hidden bg-night-mesh p-10 text-white lg:col-span-5 lg:flex lg:flex-col lg:justify-between">
          <div className="pointer-events-none absolute inset-0" aria-hidden="true">
            <div
              className="aurora-blob -right-16 top-10 h-72 w-72"
              style={{ background: 'radial-gradient(circle, rgba(14,156,138,0.75), transparent 65%)' }}
            />
            <div
              className="aurora-blob -bottom-20 -left-16 h-72 w-72"
              style={{
                background: 'radial-gradient(circle, rgba(240,183,63,0.4), transparent 65%)',
                animationDelay: '-6s',
              }}
            />
            <div className="absolute inset-0 bg-grid" />
          </div>

          <div className="relative">
            <Link to="/" aria-label={getSiteName()}>
              <Brand name={getSiteName()} onDark />
            </Link>
            <p className="eyebrow-light mt-12">
              <Sparkles className="h-3.5 w-3.5" /> Espace personnel
            </p>
            <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight">
              Reprenez le contrôle de votre{' '}
              <span className="font-serif text-[1.1em] font-normal italic text-gradient-light">
                recherche d’emploi.
              </span>
            </h2>
            <ul className="mt-8 space-y-4 text-sm text-white/70">
              {benefits.map((item) => (
                <li key={item.text} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-lime">
                    <item.icon className="h-3.5 w-3.5" />
                  </span>
                  {item.text}
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-10 text-xs leading-5 text-white/45">
            Vos favoris, candidatures, alertes et CV réunis dans un seul espace privé.
          </p>
        </aside>

        <div className="p-6 sm:p-10 lg:col-span-7 lg:p-12">
          <div className="mx-auto w-full max-w-md">
            <div className="text-center lg:text-left">
              <p className="eyebrow justify-center lg:justify-start">
                <Sparkles className="h-3.5 w-3.5" /> Espace personnel
              </p>
              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">
                {mode === 'login' ? (
                  'Connexion'
                ) : (
                  <>
                    Créer un{' '}
                    <span className="font-serif text-[1.08em] font-normal italic text-gradient">
                      compte
                    </span>
                  </>
                )}
              </h1>
              <p className="mt-2 text-sm leading-6 text-muted">
                {mode === 'login'
                  ? 'Retrouvez vos favoris, votre CV et vos offres sauvegardées.'
                  : 'Enregistrez vos favoris et votre CV pour des candidatures plus rapides.'}
              </p>
            </div>

            <div className="mt-6 inline-flex rounded-xl border border-line bg-paper p-1">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-muted hover:bg-ink/[0.04] hover:text-ink'
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-ink text-white shadow-sm'
                    : 'text-muted hover:bg-ink/[0.04] hover:text-ink'
                }`}
              >
                Inscription
              </button>
            </div>

            {error && (
              <p className="mt-5 rounded-xl border border-danger/20 bg-danger/5 p-3 text-sm text-danger">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="name" className="label">
                    Nom complet
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="input"
                    placeholder="Koffi Mensah"
                    autoComplete="name"
                  />
                </div>
              )}
              <div>
                <label htmlFor="email" className="label">
                  Adresse e-mail
                </label>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                  placeholder="vous@exemple.com"
                  autoComplete="email"
                />
              </div>
              <div>
                <label htmlFor="password" className="label">
                  Mot de passe
                </label>
                <input
                  id="password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                  placeholder="••••••••"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                />
                {mode === 'register' && (
                  <p className="mt-1.5 text-xs text-muted">8 caractères minimum.</p>
                )}
              </div>
              <button type="submit" disabled={submitting} className="btn-accent w-full !py-3">
                {submitting ? 'Patientez…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
              </button>
            </form>

            <p className="mt-6 text-center text-xs text-muted lg:text-left">
              Vous cherchez simplement une offre ?{' '}
              <Link to="/offres" className="font-medium text-ink underline-offset-4 hover:underline">
                Parcourir les offres
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
