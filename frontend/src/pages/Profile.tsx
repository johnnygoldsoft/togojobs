import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Bell, FileText, ListChecks, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { applySeo } from '../lib/seo'
import { ApplicationsContent } from './Applications'
import { AlertsContent } from './Alerts'
import { PreparationContent } from './Preparation'
import type { ApplicationSummary, AuthUser } from '../lib/types'

type TabKey = 'suivi' | 'alertes' | 'preparation' | 'securite'

const TABS: { key: TabKey; label: string; icon: typeof ListChecks }[] = [
  { key: 'suivi', label: 'Suivi', icon: ListChecks },
  { key: 'alertes', label: 'Alertes', icon: Bell },
  { key: 'preparation', label: 'CV & préparation', icon: FileText },
  { key: 'securite', label: 'Sécurité', icon: ShieldCheck },
]

export function Profile() {
  const { user, loading, setUser, logout, favorites, cvScores, loadMatches, clearCvScores } = useAuth()
  const [searchParams, setSearchParams] = useSearchParams()

  const tabParam = searchParams.get('tab')
  const tab: TabKey = TABS.some((t) => t.key === tabParam) ? (tabParam as TabKey) : 'suivi'

  const [name, setName] = useState(user?.name ?? '')
  const [preferredCategory, setPreferredCategory] = useState(user?.preferred_category ?? '')
  const [preferredLocation, setPreferredLocation] = useState(user?.preferred_location ?? '')
  const [profileMsg, setProfileMsg] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [cvLoading, setCvLoading] = useState(false)
  const [cvError, setCvError] = useState<string | null>(null)

  const [appSummary, setAppSummary] = useState<ApplicationSummary | null>(null)
  const [alertCount, setAlertCount] = useState<number | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSaving, setPasswordSaving] = useState(false)

  useEffect(() => {
    applySeo({ title: 'Mon espace — Kekeli Emploi' })
  }, [])

  useEffect(() => {
    if (!user) return
    api<{ summary: ApplicationSummary }>('/api/applications')
      .then((res) => setAppSummary(res.summary))
      .catch(() => setAppSummary(null))
    api<{ searches: { is_active: boolean }[] }>('/api/saved-searches')
      .then((res) => setAlertCount((res.searches ?? []).filter((s) => s.is_active).length))
      .catch(() => setAlertCount(null))
  }, [user])

  useEffect(() => {
    if (user) {
      setName(user.name)
      setPreferredCategory(user.preferred_category ?? '')
      setPreferredLocation(user.preferred_location ?? '')
    }
  }, [user])

  if (loading) {
    return <div className="container-page py-16 text-sm text-muted">Chargement du profil…</div>
  }

  if (!user) return <Navigate to="/connexion" replace />

  const setTab = (next: TabKey) => {
    setSearchParams(next === 'suivi' ? {} : { tab: next }, { replace: true })
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setProfileMsg(null)
    setProfileError(null)
    try {
      const data = await api<{ user: AuthUser }>('/api/profile', {
        method: 'PATCH',
        body: {
          name,
          preferred_category: preferredCategory || null,
          preferred_location: preferredLocation || null,
        },
      })
      setUser(data.user)
      setProfileMsg('Profil mis à jour.')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Erreur lors de la mise à jour.')
    } finally {
      setSaving(false)
    }
  }

  const uploadCv = async (file: File) => {
    setCvLoading(true)
    setCvError(null)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      const data = await api<{ user: AuthUser }>('/api/profile/cv', {
        method: 'POST',
        body: formData,
      })
      setUser(data.user)
      await loadMatches()
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Impossible d’analyser ce PDF.')
    } finally {
      setCvLoading(false)
    }
  }

  const removeCv = async () => {
    setCvLoading(true)
    setCvError(null)
    try {
      const data = await api<{ user: AuthUser }>('/api/profile/cv', { method: 'DELETE' })
      setUser(data.user)
      clearCvScores()
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Erreur lors de la suppression.')
    } finally {
      setCvLoading(false)
    }
  }

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setPasswordMsg(null)
    setPasswordError(null)
    if (newPassword !== confirmPassword) {
      setPasswordError('Les deux mots de passe ne correspondent pas.')
      return
    }
    setPasswordSaving(true)
    try {
      await api('/api/profile/password', {
        method: 'POST',
        body: {
          current_password: currentPassword,
          password: newPassword,
          password_confirmation: confirmPassword,
        },
      })
      setPasswordMsg('Mot de passe mis à jour.')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Erreur lors du changement de mot de passe.')
    } finally {
      setPasswordSaving(false)
    }
  }

  const badges: Partial<Record<TabKey, string | number | null>> = {
    suivi: appSummary ? appSummary.total : null,
    alertes: alertCount,
  }

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Compte</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink">Mon espace</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            {user.name} · {user.email} — de la recherche d’offre jusqu’à l’entretien.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/offres" className="btn-secondary">
            Voir les offres ({favorites.length} favori{favorites.length > 1 ? 's' : ''})
          </Link>
          <button type="button" onClick={() => void logout()} className="btn-secondary">
            Se déconnecter
          </button>
        </div>
      </div>

      <div
        className="mt-8 flex gap-x-6 gap-y-1 overflow-x-auto border-b border-line"
        role="tablist"
        aria-label="Sections de mon espace"
      >
        {TABS.map((item) => {
          const active = tab === item.key
          const badge = badges[item.key]
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.key)}
              className={`inline-flex shrink-0 items-center gap-1.5 border-b-2 pb-2.5 text-sm font-medium transition ${
                active ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
              {badge !== null && badge !== undefined && (
                <span className="text-xs text-muted">({badge})</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-8">
        {tab === 'suivi' && (
          <div role="tabpanel" aria-label="Suivi des candidatures">
            <ApplicationsContent embedded />
          </div>
        )}

        {tab === 'alertes' && (
          <div role="tabpanel" aria-label="Alertes e-mail">
            <AlertsContent embedded />
          </div>
        )}

        {tab === 'preparation' && (
          <div role="tabpanel" aria-label="CV et préparation">
            <PreparationContent embedded />
          </div>
        )}

        {tab === 'securite' && (
          <div role="tabpanel" aria-label="Sécurité et informations personnelles" className="space-y-6">
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="card p-6">
                <h2 className="font-display text-lg font-bold text-ink">Informations personnelles</h2>
                <p className="mt-1 text-sm text-muted">
                  Ces préférences nous aident à mieux comprendre votre recherche.
                </p>
                {profileMsg && <p className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent">{profileMsg}</p>}
                {profileError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{profileError}</p>}
                <form onSubmit={saveProfile} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="profile-name" className="label">
                      Nom complet
                    </label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="input"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="pref-category" className="label">
                        Domaine recherché
                      </label>
                      <input
                        id="pref-category"
                        type="text"
                        value={preferredCategory}
                        onChange={(e) => setPreferredCategory(e.target.value)}
                        placeholder="Informatique & Tech"
                        className="input"
                      />
                    </div>
                    <div>
                      <label htmlFor="pref-location" className="label">
                        Ville souhaitée
                      </label>
                      <input
                        id="pref-location"
                        type="text"
                        value={preferredLocation}
                        onChange={(e) => setPreferredLocation(e.target.value)}
                        placeholder="Lomé"
                        className="input"
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={saving} className="btn-primary">
                    {saving ? 'Enregistrement…' : 'Enregistrer les modifications'}
                  </button>
                </form>
              </section>

              <section className="card p-6">
                <h2 className="font-display text-lg font-bold text-ink">CV enregistré</h2>
                <p className="mt-1 text-sm text-muted">
                  Importez votre CV PDF pour trier les offres par pertinence lors de vos recherches.
                </p>
                {cvError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{cvError}</p>}

                {user.cv_path ? (
                  <div className="mt-5 rounded-lg border border-line bg-paper p-4">
                    <p className="text-sm font-semibold text-ink">CV actif et sauvegardé</p>
                    {user.cv_keywords && user.cv_keywords.length > 0 && (
                      <p className="mt-2 text-sm leading-6 text-muted">
                        Mots-clés extraits : {user.cv_keywords.slice(0, 12).join(', ')}
                      </p>
                    )}
                    {cvScores && (
                      <p className="mt-2 text-sm text-accent">
                        Correspondance calculée pour {Object.keys(cvScores).length} offres actives.
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-3">
                      <label className="btn-secondary cursor-pointer">
                        {cvLoading ? 'Analyse…' : 'Remplacer le CV'}
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          disabled={cvLoading}
                          onChange={(e) => {
                            const file = e.target.files?.[0]
                            if (file) void uploadCv(file)
                            e.target.value = ''
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        disabled={cvLoading}
                        onClick={() => void removeCv()}
                        className="btn-ghost text-danger hover:bg-danger/5 hover:text-danger"
                      >
                        Supprimer le CV
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="btn-primary mt-5 cursor-pointer">
                    {cvLoading ? 'Analyse du CV…' : 'Importer mon CV (PDF)'}
                    <input
                      type="file"
                      accept="application/pdf"
                      className="hidden"
                      disabled={cvLoading}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void uploadCv(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                )}
                <p className="mt-4 text-xs text-muted">PDF uniquement, 5 Mo maximum. Votre fichier reste privé.</p>
              </section>
            </div>

            <section className="card p-6">
              <h2 className="font-display text-lg font-bold text-ink">Sécurité</h2>
              <p className="mt-1 text-sm text-muted">Modifiez votre mot de passe de connexion.</p>
              {passwordMsg && <p className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent">{passwordMsg}</p>}
              {passwordError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{passwordError}</p>}
              <form onSubmit={changePassword} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="current-password" className="label">
                    Mot de passe actuel
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="input"
                    autoComplete="current-password"
                  />
                </div>
                <div>
                  <label htmlFor="new-password" className="label">
                    Nouveau mot de passe
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="input"
                    autoComplete="new-password"
                  />
                </div>
                <div>
                  <label htmlFor="confirm-password" className="label">
                    Confirmer
                  </label>
                  <input
                    id="confirm-password"
                    type="password"
                    required
                    minLength={8}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input"
                    autoComplete="new-password"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button type="submit" disabled={passwordSaving} className="btn-primary">
                    {passwordSaving ? 'Enregistrement…' : 'Mettre à jour le mot de passe'}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
