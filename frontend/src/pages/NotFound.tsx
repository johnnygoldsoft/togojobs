import { Link } from 'react-router-dom'
import { ArrowLeft, Compass, Search } from 'lucide-react'

export function NotFound() {
  return (
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div
          className="aurora-blob -left-20 top-4 h-72 w-72"
          style={{ background: 'radial-gradient(circle, rgba(14,156,138,0.35), transparent 68%)' }}
        />
        <div
          className="aurora-blob -right-16 top-10 h-80 w-80"
          style={{
            background: 'radial-gradient(circle, rgba(240,183,63,0.28), transparent 68%)',
            animationDelay: '-6s',
          }}
        />
      </div>

      <div className="container-page relative py-20 text-center sm:py-28">
        <p className="font-display text-[6rem] font-extrabold leading-none tracking-tight sm:text-[8rem]">
          <span className="text-gradient">4</span>
          <span className="font-serif font-normal italic text-ink">0</span>
          <span className="text-gradient">4</span>
        </p>
        <p className="eyebrow mt-4 justify-center">
          <Compass className="h-3.5 w-3.5" /> Erreur 404
        </p>
        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
          Cette page a pris{' '}
          <span className="font-serif text-[1.08em] font-normal italic text-gradient">un autre chemin.</span>
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm leading-6 text-muted sm:text-base">
          La page que vous cherchez n’existe pas ou a été déplacée. Reprenez votre recherche depuis
          l’accueil ou explorez les offres disponibles.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link to="/" className="btn-accent !px-5 !py-3">
            <ArrowLeft className="h-4 w-4" /> Retour à l’accueil
          </Link>
          <Link to="/offres" className="btn-secondary !px-5 !py-3">
            <Search className="h-4 w-4" /> Voir les offres
          </Link>
        </div>
      </div>
    </div>
  )
}
