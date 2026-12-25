export const API_BASE = import.meta.env.VITE_API_URL ?? ''

const TOKEN_KEY = 'togojobs_token'
const VISITOR_KEY = 'togojobs_visitor'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

export function getVisitorId(): string {
  let id = localStorage.getItem(VISITOR_KEY)
  if (!id) {
    id = `v_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`
    localStorage.setItem(VISITOR_KEY, id)
  }
  return id
}

export class ApiError extends Error {
  status: number
  errors?: Record<string, string[]>

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message)
    this.status = status
    this.errors = errors
  }
}

type RequestOptions = Omit<RequestInit, 'body'> & { body?: unknown }

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, headers, ...rest } = options
  const token = getToken()
  const finalHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...(headers as Record<string, string> | undefined),
  }

  if (token) finalHeaders.Authorization = `Bearer ${token}`
  if (body !== undefined && !(body instanceof FormData)) {
    finalHeaders['Content-Type'] = 'application/json'
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...rest,
    headers: finalHeaders,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  })

  if (res.status === 204) return undefined as T

  let data: unknown = null
  const text = await res.text()
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    const payload = (data ?? {}) as { message?: string; errors?: Record<string, string[]> }
    const firstError = payload.errors ? Object.values(payload.errors)[0]?.[0] : undefined
    throw new ApiError(
      firstError || payload.message || `Erreur HTTP ${res.status}`,
      res.status,
      payload.errors
    )
  }

  return data as T
}

export type AnalyticsEventType =
  | 'page_view'
  | 'job_view'
  | 'job_click'
  | 'job_search'
  | 'article_view'
  | 'article_share'
  | 'report_submitted'
  | 'application_created'
  | 'application_status_changed'
  | 'saved_search_created'
  | 'alert_email_sent'
  | 'preparation_viewed'
  | 'observatory_view'

export function trackEvent(
  eventType: AnalyticsEventType,
  payload: {
    path?: string
    subject_type?: 'job' | 'article' | 'page'
    subject_id?: number
    metadata?: Record<string, unknown>
  } = {}
) {
  const body = {
    event_type: eventType,
    path: payload.path ?? window.location.pathname,
    subject_type: payload.subject_type,
    subject_id: payload.subject_id,
    metadata: payload.metadata,
    visitor_id: getVisitorId(),
  }

  fetch(`${API_BASE}/api/analytics/track`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-Visitor-Id': getVisitorId(),
    },
    body: JSON.stringify(body),
    keepalive: true,
  }).catch(() => {})

  const w = window as unknown as {
    gtag?: (...args: unknown[]) => void
    fbq?: (...args: unknown[]) => void
  }
  if (w.gtag) w.gtag('event', eventType, payload)
  if (w.fbq) w.fbq('trackCustom', eventType, payload)
}
