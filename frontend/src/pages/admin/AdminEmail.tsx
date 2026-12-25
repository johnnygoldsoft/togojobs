import { useEffect, useState } from 'react'
import { api } from '../../lib/api'
import type { MailSettings } from '../../lib/types'

const providerLabels: Record<string, string> = {
  custom: 'SMTP personnalisé (OVH, Infomaniak, serveur dédié…)',
  gmail: 'Gmail / Google Workspace',
  brevo: 'Brevo (ex-Sendinblue)',
  mailgun: 'Mailgun',
  log: 'Journal local (développement — aucun e-mail réel)',
}

type FormState = {
  provider: MailSettings['provider']
  host: string
  port: string
  encryption: MailSettings['encryption']
  username: string
  password: string
  from_address: string
  from_name: string
  clear_password: boolean
}

const emptyForm: FormState = {
  provider: 'log',
  host: '',
  port: '587',
  encryption: 'tls',
  username: '',
  password: '',
  from_address: '',
  from_name: '',
  clear_password: false,
}

export function AdminEmail() {
  const [settings, setSettings] = useState<MailSettings | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [testTo, setTestTo] = useState('')
  const [testing, setTesting] = useState(false)
  const [testMessage, setTestMessage] = useState<string | null>(null)
  const [testError, setTestError] = useState<string | null>(null)

  useEffect(() => {
    api<{ settings: MailSettings }>('/api/admin/mail-settings')
      .then((res) => {
        setSettings(res.settings)
        setForm({
          provider: res.settings.provider,
          host: res.settings.host ?? '',
          port: String(res.settings.port ?? 587),
          encryption: res.settings.encryption,
          username: res.settings.username ?? '',
          password: '',
          from_address: res.settings.from_address ?? '',
          from_name: res.settings.from_name ?? '',
          clear_password: false,
        })
      })
      .catch(() => setError('Impossible de charger la configuration e-mail.'))
      .finally(() => setLoading(false))
  }, [])

  const changeProvider = (provider: MailSettings['provider']) => {
    const preset = settings?.presets?.[provider]
    if (preset) {
      setForm((prev) => ({
        ...prev,
        provider,
        host: preset.host,
        port: String(preset.port),
        encryption: preset.encryption,
      }))
    } else {
      setForm((prev) => ({ ...prev, provider }))
    }
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)
    setError(null)
    try {
      const body: Record<string, unknown> = {
        provider: form.provider,
        host: form.host.trim() || null,
        port: form.port ? Number(form.port) : null,
        encryption: form.encryption,
        username: form.username.trim() || null,
        from_address: form.from_address.trim() || null,
        from_name: form.from_name.trim() || null,
        clear_password: form.clear_password,
      }
      if (form.password) body.password = form.password
      const res = await api<{ settings: MailSettings; message: string }>('/api/admin/mail-settings', {
        method: 'PUT',
        body,
      })
      setSettings(res.settings)
      setForm((prev) => ({ ...prev, password: '', clear_password: false }))
      setMessage(res.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enregistrement impossible.')
    } finally {
      setSaving(false)
    }
  }

  const sendTest = async (e: React.FormEvent) => {
    e.preventDefault()
    setTesting(true)
    setTestMessage(null)
    setTestError(null)
    try {
      const res = await api<{ message: string }>('/api/admin/mail-settings/test', {
        method: 'POST',
        body: { to: testTo.trim() || null },
      })
      setTestMessage(res.message)
    } catch (err) {
      setTestError(err instanceof Error ? err.message : 'Envoi impossible.')
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return <div className="card h-64 animate-pulse bg-black/[0.02]" />
  }

  const isLog = form.provider === 'log'

  return (
    <div>
      <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">E-mail & alertes</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
        Branchez un fournisseur d’envoi (Gmail, Brevo, Mailgun ou SMTP personnalisé) pour les alertes
        de recherche et les e-mails de test. Le mot de passe est chiffré en base et n’est jamais
        renvoyé en clair.
      </p>

      {message && <p className="mt-5 rounded-lg bg-accent-soft p-3 text-sm text-accent">{message}</p>}
      {error && <p className="mt-5 rounded-lg bg-danger/5 p-3 text-sm text-danger">{error}</p>}

      <form onSubmit={save} className="card mt-6 space-y-5 p-6">
        <div>
          <label htmlFor="mail-provider" className="label">
            Fournisseur d’envoi
          </label>
          <select
            id="mail-provider"
            value={form.provider}
            onChange={(e) => changeProvider(e.target.value as MailSettings['provider'])}
            className="input"
          >
            {Object.entries(providerLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {form.provider === 'gmail' && (
            <p className="mt-2 text-xs leading-5 text-muted">
              Gmail exige un <strong>mot de passe d’application</strong> (compte Google avec validation en
              deux étapes activée) — pas le mot de passe habituel du compte. Utilisez l’adresse Gmail
              complète comme identifiant.
            </p>
          )}
          {isLog && (
            <p className="mt-2 text-xs leading-5 text-muted">
              En mode journal local, les e-mails ne sont pas envoyés : ils sont écrits dans{' '}
              <code>storage/logs/laravel.log</code>. Pratique pour tester sans fournisseur.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="mail-host" className="label">
              Serveur SMTP (host)
            </label>
            <input
              id="mail-host"
              type="text"
              disabled={isLog}
              value={form.host}
              onChange={(e) => setForm({ ...form, host: e.target.value })}
              className="input"
              placeholder="smtp.gmail.com"
            />
          </div>
          <div>
            <label htmlFor="mail-port" className="label">
              Port
            </label>
            <input
              id="mail-port"
              type="number"
              disabled={isLog}
              value={form.port}
              onChange={(e) => setForm({ ...form, port: e.target.value })}
              className="input"
              placeholder="587"
            />
          </div>
          <div>
            <label htmlFor="mail-encryption" className="label">
              Chiffrement
            </label>
            <select
              id="mail-encryption"
              disabled={isLog}
              value={form.encryption}
              onChange={(e) =>
                setForm({ ...form, encryption: e.target.value as MailSettings['encryption'] })
              }
              className="input"
            >
              <option value="tls">TLS (STARTTLS, port 587)</option>
              <option value="ssl">SSL (port 465)</option>
              <option value="none">Aucun</option>
            </select>
          </div>
          <div>
            <label htmlFor="mail-username" className="label">
              Identifiant (username)
            </label>
            <input
              id="mail-username"
              type="text"
              disabled={isLog}
              autoComplete="off"
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              className="input"
              placeholder="contact@votre-domaine.tg"
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="mail-password" className="label">
              Mot de passe / clé SMTP
            </label>
            <input
              id="mail-password"
              type="password"
              disabled={isLog || form.clear_password}
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input"
              placeholder={
                settings?.password_set
                  ? 'Mot de passe enregistré — laisser vide pour conserver'
                  : 'Mot de passe ou mot de passe d’application'
              }
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {settings?.password_set
                  ? 'Un mot de passe est enregistré (chiffré).'
                  : 'Aucun mot de passe enregistré.'}
              </span>
              {settings?.password_set && (
                <label className="inline-flex items-center gap-1.5 font-medium text-ink-soft">
                  <input
                    type="checkbox"
                    checked={form.clear_password}
                    onChange={(e) =>
                      setForm({ ...form, clear_password: e.target.checked, password: '' })
                    }
                  />
                  Supprimer le mot de passe enregistré
                </label>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="mail-from-address" className="label">
              Adresse d’expédition
            </label>
            <input
              id="mail-from-address"
              type="email"
              value={form.from_address}
              onChange={(e) => setForm({ ...form, from_address: e.target.value })}
              className="input"
              placeholder="contact@kekeliemploi.tg"
            />
          </div>
          <div>
            <label htmlFor="mail-from-name" className="label">
              Nom d’expéditeur
            </label>
            <input
              id="mail-from-name"
              type="text"
              value={form.from_name}
              onChange={(e) => setForm({ ...form, from_name: e.target.value })}
              className="input"
              placeholder="Kekeli Emploi"
            />
          </div>
        </div>

        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Enregistrement…' : 'Enregistrer la configuration'}
        </button>
      </form>

      <form onSubmit={sendTest} className="card mt-6 p-6">
        <h2 className="font-display text-lg font-bold text-ink">Tester l’envoi</h2>
        <p className="mt-1 text-sm text-muted">
          Envoyez un e-mail de test pour vérifier que le fournisseur configuré fonctionne. Laissez vide
          pour envoyer à l’adresse de votre compte administrateur.
        </p>
        {testMessage && <p className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent">{testMessage}</p>}
        {testError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{testError}</p>}
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor="mail-test-to" className="label">
              Destinataire du test
            </label>
            <input
              id="mail-test-to"
              type="email"
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              className="input"
              placeholder="vous@exemple.tg"
            />
          </div>
          <button type="submit" disabled={testing} className="btn-secondary">
            {testing ? 'Envoi…' : 'Envoyer un e-mail de test'}
          </button>
        </div>
      </form>
    </div>
  )
}
