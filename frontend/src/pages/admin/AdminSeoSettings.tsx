import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

type SettingsForm = Record<string, string>

const fields: { key: string; label: string; type?: 'text' | 'textarea' | 'url' | 'email'; placeholder?: string; hint?: string }[] = [
  { key: 'site_name', label: 'Nom du site', placeholder: 'Kekeli Emploi' },
  { key: 'site_tagline', label: 'Slogan', placeholder: 'Trouvez l’offre, suivez chaque candidature et préparez votre entretien au Togo.' },
  {
    key: 'meta_title',
    label: 'Meta title global',
    placeholder: 'Kekeli Emploi — Offres d’emploi et de stages au Togo',
    hint: 'Titre par défaut de la page d’accueil.',
  },
  {
    key: 'meta_description',
    label: 'Meta description globale',
    type: 'textarea',
    placeholder: 'Offres d’emploi et de stages au Togo, collectées automatiquement. Suivez vos candidatures et recevez des alertes.',
  },
  { key: 'og_image', label: 'Image de partage par défaut (URL)', type: 'url', placeholder: 'https://…' },
  { key: 'twitter_handle', label: 'Compte X / Twitter', placeholder: '@kekeliemploi' },
  { key: 'google_site_verification', label: 'Code de vérification Google Search Console', placeholder: 'abc123…' },
  { key: 'contact_email', label: 'E-mail de contact', type: 'email', placeholder: 'contact@kekeliemploi.tg' },
  { key: 'social_facebook', label: 'Page Facebook (URL)', type: 'url', placeholder: 'https://facebook.com/…' },
  { key: 'social_linkedin', label: 'Page LinkedIn (URL)', type: 'url', placeholder: 'https://linkedin.com/…' },
  { key: 'social_whatsapp', label: 'Lien WhatsApp', placeholder: 'https://wa.me/228…' },
]

const defaultSettings: SettingsForm = {
  site_name: '',
  site_tagline: '',
  meta_title: '',
  meta_description: '',
  og_image: '',
  google_analytics_id: '',
  meta_pixel_id: '',
  twitter_handle: '',
  google_site_verification: '',
  robots_txt: '',
  contact_email: '',
  social_facebook: '',
  social_linkedin: '',
  social_whatsapp: '',
}

export function AdminSeoSettings() {
  const [settings, setSettings] = useState<SettingsForm>(defaultSettings)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<{ settings: Record<string, string | null> }>('/api/admin/settings')
      .then((res) => {
        const merged: SettingsForm = { ...defaultSettings }
        Object.entries(res.settings ?? {}).forEach(([key, value]) => {
          merged[key] = value ?? ''
        })
        setSettings(merged)
      })
      .catch(() => setError('Impossible de charger les réglages.'))
      .finally(() => setLoading(false))
  }, [])

  const setField = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const payload: Record<string, string | null> = {}
      Object.entries(settings).forEach(([key, value]) => {
        payload[key] = value.trim() === '' ? null : value.trim()
      })
      await api('/api/admin/settings', { method: 'PUT', body: payload })
      setMessage('Réglages enregistrés. Les modifications sont prises en compte sur le site public.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur lors de l’enregistrement.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="card h-64 animate-pulse bg-black/[0.02]" />

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">SEO & réglages</h1>
      <p className="mt-2 text-sm text-muted">
        Identité du site, référencement, analytics et réseaux sociaux.
      </p>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <form onSubmit={submit} className="mt-6 space-y-6">
        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Identité & référencement</h2>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {fields.map((field) => (
              <div key={field.key} className={field.type === 'textarea' ? 'sm:col-span-2' : ''}>
                <label htmlFor={`setting-${field.key}`} className="label">
                  {field.label}
                </label>
                {field.type === 'textarea' ? (
                  <textarea
                    id={`setting-${field.key}`}
                    rows={3}
                    value={settings[field.key] ?? ''}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className="input resize-y"
                    placeholder={field.placeholder}
                  />
                ) : (
                  <input
                    id={`setting-${field.key}`}
                    type={field.type ?? 'text'}
                    value={settings[field.key] ?? ''}
                    onChange={(e) => setField(field.key, e.target.value)}
                    className="input"
                    placeholder={field.placeholder}
                  />
                )}
                {field.hint && <p className="mt-1.5 text-xs text-muted">{field.hint}</p>}
              </div>
            ))}
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Analytics & tracking</h2>
          <p className="mt-1 text-sm text-muted">
            Les identifiants sont injectés automatiquement sur le site public. Les statistiques
            first-party restent disponibles même sans ces identifiants.
          </p>
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="setting-ga" className="label">
                Google Analytics 4 (ID de mesure)
              </label>
              <input
                id="setting-ga"
                type="text"
                value={settings.google_analytics_id ?? ''}
                onChange={(e) => setField('google_analytics_id', e.target.value)}
                className="input"
                placeholder="G-XXXXXXXXXX"
              />
            </div>
            <div>
              <label htmlFor="setting-pixel" className="label">
                Meta Pixel (ID)
              </label>
              <input
                id="setting-pixel"
                type="text"
                inputMode="numeric"
                value={settings.meta_pixel_id ?? ''}
                onChange={(e) => setField('meta_pixel_id', e.target.value)}
                className="input"
                placeholder="1234567890"
              />
            </div>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-display text-lg font-bold text-ink">Fichier robots.txt</h2>
          <p className="mt-1 text-sm text-muted">
            Laissez vide pour utiliser le contenu par défaut (autorise tout sauf /admin et pointe
            vers le sitemap).
          </p>
          <textarea
            rows={6}
            value={settings.robots_txt ?? ''}
            onChange={(e) => setField('robots_txt', e.target.value)}
            className="input mt-4 resize-y font-mono text-[13px] leading-6"
            placeholder={'User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: http://localhost:5173/sitemap.xml'}
            aria-label="Contenu robots.txt"
          />
          <div className="mt-4 flex flex-wrap gap-4 text-sm">
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
              Voir le sitemap.xml
            </a>
            <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
              Voir le robots.txt
            </a>
          </div>
        </section>

        <div className="sticky bottom-4 flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary shadow-sm">
            {saving ? 'Enregistrement…' : 'Enregistrer les réglages'}
          </button>
        </div>
      </form>
    </div>
  )
}
