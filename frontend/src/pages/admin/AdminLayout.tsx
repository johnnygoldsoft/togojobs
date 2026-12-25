import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Briefcase,
  Flag,
  FolderTree,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  Settings,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const links = [
  { to: '/admin', label: 'Vue d’ensemble', icon: LayoutDashboard, end: true },
  { to: '/admin/sources', label: 'Sources & scraping', icon: Globe },
  { to: '/admin/offres', label: 'Offres', icon: Briefcase },
  { to: '/admin/signalements', label: 'Signalements', icon: Flag },
  { to: '/admin/articles', label: 'Articles', icon: Newspaper },
  { to: '/admin/categories', label: 'Catégories', icon: FolderTree },
  { to: '/admin/analytics', label: 'Statistiques', icon: BarChart3 },
  { to: '/admin/seo', label: 'SEO & réglages', icon: Settings },
  { to: '/admin/email', label: 'E-mail & alertes', icon: Mail },
]

export function AdminLayout() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()

  if (loading) {
    return <div className="container-page py-16 text-sm text-muted">Chargement…</div>
  }

  if (!user) return <Navigate to="/connexion" replace />

  if (user.role !== 'admin') {
    return (
      <div className="container-page py-20 text-center">
        <h1 className="font-display text-2xl font-bold text-ink">Accès réservé</h1>
        <p className="mt-2 text-sm text-muted">
          Cet espace est réservé aux administrateurs.
        </p>
        <Link to="/" className="btn-accent mt-5">
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-white/10 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]'
        : 'text-white/60 hover:bg-white/[0.06] hover:text-white'
    }`

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      <aside className="relative overflow-hidden border-b border-line bg-night-mesh text-white lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r lg:border-r-white/10">
        <div className="pointer-events-none absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-teal/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative flex items-center justify-between gap-3 p-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-lime">
              Administration
            </p>
            <p className="mt-1 font-display text-lg font-extrabold tracking-tight">
              Kekeli{' '}
              <span className="font-serif text-[1.05em] font-normal italic text-gold-bright">
                Emploi
              </span>
            </p>
          </div>
        </div>

        <nav className="relative flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `${navClass({ isActive })} whitespace-nowrap`}
            >
              <link.icon className="h-4 w-4 shrink-0" />
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="relative hidden border-t border-white/10 p-5 lg:block">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-ink"
              style={{ backgroundImage: 'var(--grad-gold)' }}
            >
              {initials}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] text-white/45">Connecté en tant que</p>
              <p className="truncate text-sm font-semibold text-white">{user.name}</p>
            </div>
          </div>
          <div className="mt-4 space-y-1.5">
            <Link
              to="/"
              className="flex items-center gap-2 text-sm font-medium text-white/65 transition hover:text-lime"
            >
              <Globe className="h-3.5 w-3.5" /> Voir le site
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => navigate('/'))
              }}
              className="flex items-center gap-2 text-sm font-medium text-white/65 transition hover:text-gold-bright"
            >
              <LogOut className="h-3.5 w-3.5" /> Se déconnecter
            </button>
          </div>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 sm:py-10">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
