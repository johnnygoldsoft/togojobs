import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { BellOff } from 'lucide-react'
import { api } from '../lib/api'
import { applySeo } from '../lib/seo'

export function Unsubscribe() {
  const { token } = useParams()
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading')
  const [message, setMessage] = useState('')

  useEffect(() => {
    applySeo({ title: 'Désinscription des alertes — Kekeli Emploi' })
    let active = true
    if (!token) {
      setState('error')
      setMessage('Lien de désinscription invalide.')
      return
    }
    api<{ message: string; label?: string }>(`/api/saved-searches/unsubscribe/${token}`, {
      method: 'POST',
    })
      .then((res) => {
        if (!active) return
        setMessage(
          res.label
            ? `L’alerte « ${res.label} » est désormais désactivée. ${res.message}`
            : res.message
        )
        setState('done')
      })
      .catch((err) => {
        if (!active) return
        setMessage(err instanceof Error ? err.message : 'Lien de désinscription invalide ou expiré.')
        setState('error')
      })
    return () => {
      active = false
    }
  }, [token])

  return (
    <div className="container-page py-16 sm:py-24">
      <div className="card mx-auto max-w-lg p-8 text-center">
        <BellOff className="mx-auto h-7 w-7 text-muted" />
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink">
          {state === 'loading'
            ? 'Désinscription en cours…'
            : state === 'done'
              ? 'Alerte désactivée'
              : 'Désinscription impossible'}
        </h1>
        <p className={`mt-3 text-sm leading-6 ${state === 'error' ? 'text-danger' : 'text-muted'}`}>
          {state === 'loading' ? 'Nous traitons votre demande.' : message}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn-primary">
            Retour à l’accueil
          </Link>
          <Link to="/offres" className="btn-secondary">
            Voir les offres
          </Link>
        </div>
      </div>
    </div>
  )
}
