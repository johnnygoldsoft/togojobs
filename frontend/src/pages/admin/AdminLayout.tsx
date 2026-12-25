import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const links = [
  { to: '/admin', label: 'Vue d’ensemble', end: true },
  { to: '/admin/sources', label: 'Sources & scraping' },
  { to: '/admin/offres', label: 'Offres' },
  { to: '/admin/signalements', label: 'Signalements' },
  { to: '/admin/articles', label: 'Articles' },
  { to: '/admin/categories', label: 'Catégories' },
  { to: '/admin/analytics', label: 'Statistiques' },
  { to: '/admin/seo', label: 'SEO & réglages' },
  { to: '/admin/email', label: 'E-mail & alertes' },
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
        <Link to="/" className="btn-primary mt-5">
          Retour à l’accueil
        </Link>
      </div>
    )
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-accent-soft text-accent' : 'text-ink-soft hover:bg-black/[0.04] hover:text-ink'
    }`

  return (
    <div className="flex min-h-[calc(100vh-4rem)] flex-col lg:flex-row">
      <aside className="border-b border-line bg-surface lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Administration
          </p>
          <p className="mt-1 font-display text-lg font-extrabold text-ink">
            Kekeli <span className="text-accent">Emploi</span>
          </p>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:overflow-visible">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => `${navClass({ isActive })} whitespace-nowrap`}>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="hidden border-t border-line p-5 lg:block">
          <p className="text-xs text-muted">Connecté en tant que</p>
          <p className="mt-0.5 truncate text-sm font-semibold text-ink">{user.name}</p>
          <div className="mt-3 space-y-1">
            <Link to="/" className="block text-sm font-medium text-ink-soft hover:text-ink">
              Voir le site
            </Link>
            <button
              type="button"
              onClick={() => {
                void logout().then(() => navigate('/'))
              }}
              className="text-sm font-medium text-danger hover:underline"
            >
              Se déconnecter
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
