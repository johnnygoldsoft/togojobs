import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { api, getToken, setToken as persistToken } from '../lib/api'
import type { AuthUser } from '../lib/types'

const FAV_KEY = 'togojobs_favorites'

type AuthContextValue = {
  user: AuthUser | null
  token: string | null
  loading: boolean
  favorites: number[]
  cvScores: Record<number, number> | null
  login: (email: string, password: string) => Promise<AuthUser>
  register: (name: string, email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  toggleFavorite: (jobId: number) => Promise<void>
  setUser: (user: AuthUser | null) => void
  loadMatches: () => Promise<void>
  clearCvScores: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readLocalFavorites(): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(FAV_KEY) || '[]')
    return Array.isArray(raw) ? raw.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setTokenState] = useState<string | null>(() => getToken())
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(() => Boolean(getToken()))
  const [favorites, setFavorites] = useState<number[]>(() => readLocalFavorites())
  const [cvScores, setCvScores] = useState<Record<number, number> | null>(null)

  const loadMatches = useCallback(async () => {
    try {
      const data = await api<{ scores: Record<number, number> | unknown[] }>('/api/profile/matches')
      const raw = data.scores
      if (!raw || Array.isArray(raw) || Object.keys(raw).length === 0) {
        setCvScores(null)
        return
      }
      setCvScores(raw as Record<number, number>)
    } catch {
      setCvScores(null)
    }
  }, [])

  const fetchMe = useCallback(async () => {
    const data = await api<{ user: AuthUser; favorite_ids: number[] }>('/api/auth/me')
    setUser(data.user)
    if (Array.isArray(data.favorite_ids)) {
      setFavorites(data.favorite_ids.map(Number))
      localStorage.setItem(FAV_KEY, JSON.stringify(data.favorite_ids.map(Number)))
    }
    if (data.user?.cv_path && (data.user.cv_keywords?.length ?? 0) > 0) {
      loadMatches()
    } else {
      setCvScores(null)
    }
  }, [loadMatches])

  useEffect(() => {
    let active = true
    if (!token) {
      setLoading(false)
      return
    }
    setLoading(true)
    fetchMe()
      .catch(() => {
        if (!active) return
        persistToken(null)
        setTokenState(null)
        setUser(null)
        setCvScores(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [token, fetchMe])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api<{ user: AuthUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: { email, password },
      })
      persistToken(data.token)
      setTokenState(data.token)
      setUser(data.user)
      await fetchMe().catch(() => {})
      return data.user
    },
    [fetchMe]
  )

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const data = await api<{ user: AuthUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: { name, email, password },
      })
      persistToken(data.token)
      setTokenState(data.token)
      setUser(data.user)
      await fetchMe().catch(() => {})
      return data.user
    },
    [fetchMe]
  )

  const logout = useCallback(async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {
      // ignore network errors on logout
    }
    persistToken(null)
    setTokenState(null)
    setUser(null)
    setCvScores(null)
    setFavorites(readLocalFavorites())
  }, [])

  const toggleFavorite = useCallback(
    async (jobId: number) => {
      const wasFavorite = favorites.includes(jobId)
      const optimistic = wasFavorite
        ? favorites.filter((id) => id !== jobId)
        : [...favorites, jobId]
      setFavorites(optimistic)
      localStorage.setItem(FAV_KEY, JSON.stringify(optimistic))

      if (!token) return

      try {
        const data = await api<{ favorite_ids: number[] }>(`/api/favorites/${jobId}`, {
          method: wasFavorite ? 'DELETE' : 'POST',
        })
        const ids = data.favorite_ids.map(Number)
        setFavorites(ids)
        localStorage.setItem(FAV_KEY, JSON.stringify(ids))
      } catch {
        setFavorites(favorites)
        localStorage.setItem(FAV_KEY, JSON.stringify(favorites))
      }
    },
    [favorites, token]
  )

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      loading,
      favorites,
      cvScores,
      login,
      register,
      logout,
      toggleFavorite,
      setUser,
      loadMatches,
      clearCvScores: () => setCvScores(null),
    }),
    [user, token, loading, favorites, cvScores, login, register, logout, toggleFavorite, loadMatches]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
