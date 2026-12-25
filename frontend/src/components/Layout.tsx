import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applyPublicSettings } from '../lib/seo'
import type { PublicSettings } from '../lib/types'

export function Brand({ name, className = '' }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const last = parts.length > 1 ? parts[parts.length - 1] : ''
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0] || name
  return (
    <span className={className}>
      {first}
      {last && (
        <>
          {' '}
          <span className="text-accent">{last}</span>
        </>
      )}
    </span>
  )
}

export function Layout() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [settings, setSettings] = useState<PublicSettings>({})

  useEffect(() => {
    api<{ settings: PublicSettings }>('/api/settings/public')
      .then((data) => {
        setSettings(data.settings ?? {})
        applyPublicSettings(data.settings ?? {})
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
    setMobileOpen(false)
    trackEvent('page_view', {
      path: location.pathname + location.search,
      subject_type: 'page',
    })
  }, [location.pathname, location.search])

  const siteName = settings.site_name || 'Kekeli Emploi'
  const pathname = location.pathname
  const navClass = (active: boolean) =>
    `border-b-2 pb-0.5 text-sm font-medium transition ${
      active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
    }`
  const spaceActive = pathname.startsWith('/profil') || pathname.startsWith('/mon-espace')

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-paper/95 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-6">
          <Link to="/" className="font-display text-lg font-extrabold tracking-tight text-ink">
            <Brand name={siteName} />
          </Link>

          <nav className="hidden items-center gap-7 md:flex">
            <NavLink to="/offres" className={({ isActive }) => navClass(isActive)}>
              Offres
            </NavLink>
            <NavLink to="/observatoire" className={({ isActive }) => navClass(isActive)}>
              Observatoire
            </NavLink>
            <NavLink to="/conseils" className={({ isActive }) => navClass(isActive)}>
              Conseils
            </NavLink>
            <Link to={user ? '/profil' : '/connexion'} className={navClass(spaceActive)}>
              Mon espace
            </Link>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {!loading && user ? (
              <>
                {user.role === 'admin' && (
                  <Link to="/admin" className="btn-ghost text-sm">
                    Administration
                  </Link>
                )}
                <Link to="/profil" className="btn-secondary !py-2 text-sm">
                  {user.name.split(' ')[0]}
                </Link>
              </>
            ) : !loading ? (
              <Link to="/connexion" className="btn-primary !py-2 text-sm">
                Se connecter
              </Link>
            ) : null}
          </div>

          <button
            type="button"
            className="btn-ghost md:hidden"
            aria-label="Ouvrir le menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-line bg-paper md:hidden">
            <div className="container-page flex flex-col gap-1 py-3">
              <Link to="/offres" className="btn-ghost justify-start">
                Offres
              </Link>
              <Link to="/observatoire" className="btn-ghost justify-start">
                Observatoire
              </Link>
              <Link to="/conseils" className="btn-ghost justify-start">
                Conseils
              </Link>
              <Link to={user ? '/profil' : '/connexion'} className="btn-ghost justify-start">
                Mon espace
              </Link>
              <a href="/feed" target="_blank" rel="noopener noreferrer" className="btn-ghost justify-start">
                Flux RSS
              </a>
              <div className="my-2 border-t border-line" />
              {!loading && user ? (
                <>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="btn-ghost justify-start">
                      Administration
                    </Link>
                  )}
                  <Link to="/profil" className="btn-primary">
                    {user.name.split(' ')[0]} · Mon espace
                  </Link>
                </>
              ) : (
                <Link to="/connexion" className="btn-primary">
                  Se connecter
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <div className="container-page grid grid-cols-1 gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="font-display text-lg font-extrabold tracking-tight text-ink">
              <Brand name={siteName} />
            </Link>
            <p className="mt-3 max-w-xs text-sm leading-6 text-muted">
              {settings.site_tagline ||
                'Trouvez l’offre, suivez chaque candidature et préparez votre entretien au Togo.'}
            </p>
          </div>
          <div>
            <p className="label">Explorer</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li>
                <Link to="/offres" className="hover:text-ink">
                  Toutes les offres
                </Link>
              </li>
              <li>
                <Link to="/offres?job_type=Stage" className="hover:text-ink">
                  Stages
                </Link>
              </li>
              <li>
                <Link to="/observatoire" className="hover:text-ink">
                  Observatoire de l’emploi
                </Link>
              </li>
              <li>
                <Link to="/conseils" className="hover:text-ink">
                  Conseils carrière
                </Link>
              </li>
              <li>
                <a href="/feed" target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                  Flux RSS
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="label">Compte</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              <li>
                <Link to="/profil" className="hover:text-ink">
                  Mon espace
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=suivi" className="hover:text-ink">
                  Suivi de candidatures
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=alertes" className="hover:text-ink">
                  Mes alertes emploi
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=preparation" className="hover:text-ink">
                  CV & préparation
                </Link>
              </li>
              {user?.role === 'admin' && (
                <li>
                  <Link to="/admin" className="hover:text-ink">
                    Administration
                  </Link>
                </li>
              )}
            </ul>
          </div>
          <div>
            <p className="label">Contact</p>
            <ul className="space-y-2 text-sm text-ink-soft">
              {settings.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className="hover:text-ink">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.social_facebook && (
                <li>
                  <a href={settings.social_facebook} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                    Facebook
                  </a>
                </li>
              )}
              {settings.social_linkedin && (
                <li>
                  <a href={settings.social_linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-ink">
                    LinkedIn
                  </a>
                </li>
              )}
              {!settings.contact_email && !settings.social_facebook && !settings.social_linkedin && (
                <li className="text-muted">
                  {siteName} — Lomé, Togo
                </li>
              )}
            </ul>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="container-page flex flex-col justify-between gap-2 py-4 text-xs text-muted sm:flex-row">
            <span>
              © {new Date().getFullYear()} {siteName}. Tous droits réservés.
            </span>
            <span>Agrégateur d’offres d’emploi et de stages au Togo.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
