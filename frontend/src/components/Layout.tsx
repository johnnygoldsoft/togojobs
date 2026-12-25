import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Menu,
  Rss,
  UserRound,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api, trackEvent } from '../lib/api'
import { applyPublicSettings } from '../lib/seo'
import type { PublicSettings } from '../lib/types'

export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-[0_8px_18px_-10px_rgba(11,97,83,0.85)] ${className}`}
      style={{ backgroundImage: 'var(--grad-brand)' }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-[62%] w-[62%]" fill="none">
        <path
          d="M10.5 6.5v19M10.5 17l8.5-10.5M10.5 17l9.5 9"
          stroke="white"
          strokeWidth="3.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="23.6" cy="8.2" r="2.5" fill="#f5c453" />
      </svg>
    </span>
  )
}

export function Brand({
  name,
  className = '',
  onDark = false,
}: {
  name: string
  className?: string
  onDark?: boolean
}) {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const last = parts.length > 1 ? parts[parts.length - 1] : ''
  const first = parts.length > 1 ? parts.slice(0, -1).join(' ') : parts[0] || name
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <BrandMark />
      <span
        className={`font-display text-lg font-extrabold tracking-tight ${
          onDark ? 'text-white' : 'text-ink'
        }`}
      >
        {first}
        {last && (
          <>
            {' '}
            <span className={onDark ? 'text-gold-bright' : 'text-gradient'}>{last}</span>
          </>
        )}
      </span>
    </span>
  )
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

const navItems = [
  { to: '/offres', label: 'Offres', icon: Briefcase },
  { to: '/observatoire', label: 'Observatoire', icon: BarChart3 },
  { to: '/conseils', label: 'Conseils', icon: BookOpen },
]

export function Layout() {
  const { user, loading } = useAuth()
  const location = useLocation()
  const reduceMotion = useReducedMotion()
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
  const spaceActive = pathname.startsWith('/profil') || pathname.startsWith('/mon-espace')

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
      isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-ink/[0.05] hover:text-ink'
    }`
  const spaceClass = `rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
    spaceActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-ink/[0.05] hover:text-ink'
  }`

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40">
        <div className="h-[3px] w-full" style={{ backgroundImage: 'var(--grad-brand)' }} />
        <div className="border-b border-line/70 bg-paper/85 backdrop-blur-xl">
          <div className="container-page flex h-16 items-center justify-between gap-4">
            <Link to="/" aria-label={siteName} onClick={() => setMobileOpen(false)}>
              <Brand name={siteName} />
            </Link>

            <nav className="hidden items-center gap-1 md:flex" aria-label="Navigation principale">
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} className={navClass}>
                  {item.label}
                </NavLink>
              ))}
              <Link to={user ? '/profil' : '/connexion'} className={spaceClass}>
                Mon espace
              </Link>
            </nav>

            <div className="hidden items-center gap-2 md:flex">
              {!loading && user ? (
                <>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="btn-ghost text-sm">
                      Administration
                    </Link>
                  )}
                  <Link
                    to="/profil"
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-3.5 text-sm font-semibold text-ink shadow-[var(--shadow-sm)] transition hover:border-accent/40"
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold text-white"
                      style={{ backgroundImage: 'var(--grad-brand)' }}
                    >
                      {initials(user.name)}
                    </span>
                    {user.name.split(' ')[0]}
                  </Link>
                </>
              ) : !loading ? (
                <Link to="/connexion" className="btn-accent !px-4 !py-2 text-sm">
                  Se connecter
                </Link>
              ) : null}
            </div>

            <button
              type="button"
              className="btn-ghost md:hidden"
              aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
              className="overflow-hidden border-b border-line/70 bg-paper/95 backdrop-blur-xl md:hidden"
            >
              <div className="container-page flex flex-col gap-1 py-4">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        isActive ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-ink/[0.05]'
                      }`
                    }
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </NavLink>
                ))}
                <Link
                  to={user ? '/profil' : '/connexion'}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-ink/[0.05]"
                >
                  <UserRound className="h-4 w-4" />
                  Mon espace
                </Link>
                <a
                  href="/feed"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-soft transition hover:bg-ink/[0.05]"
                >
                  <Rss className="h-4 w-4" />
                  Flux RSS
                </a>
                <div className="my-2 border-t border-line" />
                {!loading && user ? (
                  <>
                    {user.role === 'admin' && (
                      <Link to="/admin" onClick={() => setMobileOpen(false)} className="btn-ghost justify-start">
                        Administration
                      </Link>
                    )}
                    <Link to="/profil" onClick={() => setMobileOpen(false)} className="btn-accent">
                      {user.name.split(' ')[0]} · Mon espace
                    </Link>
                  </>
                ) : (
                  <Link to="/connexion" onClick={() => setMobileOpen(false)} className="btn-accent">
                    Se connecter
                  </Link>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet />
        </motion.div>
      </main>

      <footer className="relative mt-8 overflow-hidden bg-night-mesh text-white">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-60" />
        <div
          className="aurora-blob -left-24 top-0 h-72 w-72"
          style={{ background: 'radial-gradient(circle, rgba(14,156,138,0.55), transparent 70%)' }}
        />
        <div
          className="aurora-blob -right-16 bottom-0 h-80 w-80"
          style={{
            background: 'radial-gradient(circle, rgba(240,183,63,0.35), transparent 70%)',
            animationDelay: '-6s',
          }}
        />

        <div className="container-page relative grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" aria-label={siteName}>
              <Brand name={siteName} onDark />
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-6 text-white/65">
              {settings.site_tagline ||
                'Trouvez l’offre, suivez chaque candidature et préparez votre entretien au Togo.'}
            </p>
            <a
              href="/feed"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-white/80 transition hover:border-lime/50 hover:text-lime"
            >
              <Rss className="h-3.5 w-3.5" /> S’abonner au flux RSS
            </a>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">Explorer</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/offres" className="transition hover:text-lime">
                  Toutes les offres
                </Link>
              </li>
              <li>
                <Link to="/offres?job_type=Stage" className="transition hover:text-lime">
                  Stages
                </Link>
              </li>
              <li>
                <Link to="/observatoire" className="transition hover:text-lime">
                  Observatoire de l’emploi
                </Link>
              </li>
              <li>
                <Link to="/conseils" className="transition hover:text-lime">
                  Conseils carrière
                </Link>
              </li>
              <li>
                <Link to="/conseils/reperer-une-fausse-offre-emploi-togo" className="transition hover:text-lime">
                  Repérer une fausse offre
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">Compte</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              <li>
                <Link to="/profil" className="transition hover:text-lime">
                  Mon espace
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=suivi" className="transition hover:text-lime">
                  Suivi de candidatures
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=alertes" className="transition hover:text-lime">
                  Mes alertes emploi
                </Link>
              </li>
              <li>
                <Link to="/profil?tab=preparation" className="transition hover:text-lime">
                  CV & préparation
                </Link>
              </li>
              {user?.role === 'admin' && (
                <li>
                  <Link to="/admin" className="transition hover:text-lime">
                    Administration
                  </Link>
                </li>
              )}
            </ul>
          </div>

          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/45">Contact</p>
            <ul className="mt-4 space-y-2.5 text-sm text-white/70">
              {settings.contact_email && (
                <li>
                  <a href={`mailto:${settings.contact_email}`} className="transition hover:text-lime">
                    {settings.contact_email}
                  </a>
                </li>
              )}
              {settings.social_facebook && (
                <li>
                  <a
                    href={settings.social_facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-lime"
                  >
                    Facebook
                  </a>
                </li>
              )}
              {settings.social_linkedin && (
                <li>
                  <a
                    href={settings.social_linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="transition hover:text-lime"
                  >
                    LinkedIn
                  </a>
                </li>
              )}
              {!settings.contact_email && !settings.social_facebook && !settings.social_linkedin && (
                <li className="text-white/60">{siteName} — Lomé, Togo</li>
              )}
            </ul>
            <p className="mt-5 text-xs leading-5 text-white/40">
              Kekeli signifie « lumière ». Notre mission : éclairer chaque étape de votre candidature.
            </p>
          </div>
        </div>

        <div className="relative border-t border-white/10">
          <div className="container-page flex flex-col justify-between gap-2 py-5 text-xs text-white/45 sm:flex-row">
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
