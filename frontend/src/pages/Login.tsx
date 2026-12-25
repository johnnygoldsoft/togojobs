import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { applySeo, getSiteName } from '../lib/seo'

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
    <div className="container-page flex justify-center py-16 sm:py-20">
      <div className="w-full max-w-md">
        <div className="text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Espace personnel</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">
            {mode === 'login' ? 'Connexion' : 'Créer un compte'}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {mode === 'login'
              ? 'Retrouvez vos favoris, votre CV et vos offres sauvegardées.'
              : 'Enregistrez vos favoris et votre CV pour des candidatures plus rapides.'}
          </p>
        </div>

        <div className="card mt-8 p-6 sm:p-8">
          <div className="mb-6 flex gap-6 border-b border-line">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`border-b-2 pb-2 text-sm font-semibold transition ${
                mode === 'login' ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`border-b-2 pb-2 text-sm font-semibold transition ${
                mode === 'register' ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              Inscription
            </button>
          </div>

          {error && (
            <p className="mb-4 rounded-lg border border-danger/20 bg-danger/5 p-3 text-sm text-danger">
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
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
            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? 'Patientez…' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-muted">
          Vous cherchez simplement une offre ?{' '}
          <Link to="/offres" className="font-medium text-ink underline-offset-4 hover:underline">
            Parcourir les offres
          </Link>
        </p>
      </div>
    </div>
  )
}
