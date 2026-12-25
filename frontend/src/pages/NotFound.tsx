import { Link } from 'react-router-dom'

export function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Erreur 404</p>
      <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink">Page introuvable</h1>
      <p className="mt-3 text-sm text-muted">La page que vous cherchez n’existe pas ou a été déplacée.</p>
      <Link to="/" className="btn-primary mt-6">
        Retour à l’accueil
      </Link>
    </div>
  )
}
