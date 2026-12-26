import { useEffect, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  Bell,
  Bookmark,
  Briefcase,
  FileText,
  ListChecks,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/api'
import { applySeo, getSiteName } from '../lib/seo'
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
  const reduceMotion = useReducedMotion()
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
  const [cvMsg, setCvMsg] = useState<string | null>(null)

  const [appSummary, setAppSummary] = useState<ApplicationSummary | null>(null)
  const [alertCount, setAlertCount] = useState<number | null>(null)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMsg, setPasswordMsg] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSaving, setPasswordSaving] = useState(false)

  useEffect(() => {
    applySeo({ title: `Mon espace — ${getSiteName()}` })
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
    setCvMsg(null)
    try {
      const formData = new FormData()
      formData.append('cv', file)
      const data = await api<{ user: AuthUser; keywords_count?: number }>('/api/profile/cv', {
        method: 'POST',
        body: formData,
      })
      setUser(data.user)
      await loadMatches()
      const count = data.keywords_count ?? data.user.cv_keywords?.length ?? 0
      setCvMsg(
        `CV analysé : ${count} mot${count > 1 ? 's' : ''}-clé${count > 1 ? 's' : ''} détecté${count > 1 ? 's' : ''}. Score de correspondance affiché sur les offres.`
      )
    } catch (err) {
      setCvError(err instanceof Error ? err.message : 'Impossible d’analyser ce PDF.')
    } finally {
      setCvLoading(false)
    }
  }

  const removeCv = async () => {
    setCvLoading(true)
    setCvError(null)
    setCvMsg(null)
    try {
      const data = await api<{ user: AuthUser }>('/api/profile/cv', { method: 'DELETE' })
      setUser(data.user)
      clearCvScores()
      setCvMsg('CV supprimé.')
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

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')

  const profile = user.cv_profile
  const profileItems = [
    profile?.years_experience != null
      ? `${profile.years_experience} an${profile.years_experience > 1 ? 's' : ''} d’expérience`
      : null,
    profile?.education ?? null,
    profile?.languages?.length ? profile.languages.join(', ') : null,
  ].filter(Boolean) as string[]
  const strongMatches = cvScores
    ? Object.values(cvScores).filter((score) => score >= 50).length
    : 0

  return (
    <div>
      <section className="relative overflow-hidden border-b border-line bg-hero-mesh">
        <div className="pointer-events-none absolute inset-0 bg-grid-ink opacity-60" aria-hidden="true" />
        <div className="container-page relative py-10 sm:py-12">
          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl font-display text-lg font-extrabold text-white shadow-[var(--shadow-glow)]"
                style={{ backgroundImage: 'var(--grad-brand)' }}
                aria-hidden="true"
              >
                {initials}
              </span>
              <div>
                <p className="eyebrow">Compte</p>
                <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  Mon{' '}
                  <span className="font-serif text-[1.08em] font-normal italic text-gradient">espace</span>
                </h1>
                <p className="mt-1.5 text-sm leading-6 text-muted">
                  {user.name} · {user.email} — de la recherche d’offre jusqu’à l’entretien.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:shrink-0">
              <Link to="/offres" className="btn-secondary !py-2 text-sm">
                <Briefcase className="h-4 w-4" />
                Voir les offres
              </Link>
              <button
                type="button"
                onClick={() => void logout()}
                className="btn-ghost !py-2 text-sm"
              >
                <LogOut className="h-4 w-4" />
                Se déconnecter
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-2 text-xs font-medium text-ink-soft">
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 py-1.5">
              <ListChecks className="h-3.5 w-3.5 text-accent" />
              {appSummary ? appSummary.total : 0} candidature{appSummary && appSummary.total > 1 ? 's' : ''}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 py-1.5">
              <Bell className="h-3.5 w-3.5 text-gold" />
              {alertCount ?? 0} alerte{alertCount && alertCount > 1 ? 's' : ''} active
              {alertCount && alertCount > 1 ? 's' : ''}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3.5 py-1.5">
              <Bookmark className="h-3.5 w-3.5 text-teal" />
              {favorites.length} favori{favorites.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-10">
        <div
          className="inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-[var(--shadow-sm)]"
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
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                  active ? 'bg-ink text-white shadow-sm' : 'text-muted hover:bg-ink/[0.05] hover:text-ink'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
                {badge !== null && badge !== undefined && (
                  <span className={`text-xs ${active ? 'text-white/65' : 'text-muted'}`}>({badge})</span>
                )}
              </button>
            )
          })}
        </div>

        <motion.div
          key={tab}
          className="mt-8"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
        >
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
                  Importez votre CV PDF pour afficher votre score de correspondance sur chaque offre et
                  trier les offres par pertinence.
                </p>
                {cvMsg && (
                  <div className="mt-4 rounded-lg bg-accent-soft p-3 text-sm text-accent">
                    <p>{cvMsg}</p>
                    {user.cv_path && (
                      <Link
                        to="/offres?sort=relevance"
                        className="mt-1.5 inline-flex text-xs font-semibold underline underline-offset-4"
                      >
                        Voir les offres classées par pertinence
                      </Link>
                    )}
                  </div>
                )}
                {cvError && <p className="mt-4 rounded-lg bg-danger/5 p-3 text-sm text-danger">{cvError}</p>}

                {user.cv_path ? (
                  <div className="mt-5 rounded-lg border border-line bg-paper p-4">
                    <p className="text-sm font-semibold text-ink">CV actif et sauvegardé</p>
                    {profileItems.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {profileItems.map((item) => (
                          <span key={item} className="chip">
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                    {user.cv_keywords && user.cv_keywords.length > 0 && (
                      <p className="mt-2 text-sm leading-6 text-muted">
                        Mots-clés extraits : {user.cv_keywords.slice(0, 12).join(', ')}
                      </p>
                    )}
                    {cvScores && (
                      <p className="mt-2 text-sm text-accent">
                        Correspondance calculée pour {Object.keys(cvScores).length} offres actives
                        {strongMatches > 0 ? ` · ${strongMatches} avec un bon match (≥ 50 %)` : ''}.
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
        </motion.div>
      </div>
    </div>
  )
}
