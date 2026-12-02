/**
 * System API client - connects to the browser-facing `/api/*` surface.
 *
 * In local dev, Next.js rewrites forward `/api/*` to `trading-engine`.
 * In production, Nginx splits auth/system routes and trading routes behind
 * the same browser-facing `/app/api/*` prefix.
 */
import { DEFAULT_LOCALE, isSupportedLocale, LOCALE_TAGS } from '@/lib/i18n'
import {
  redirectToBackupOrigin,
  shouldFailoverNetworkError,
  shouldFailoverStatus,
} from '@/lib/domain'

/**
 * Get the Next.js basePath (e.g. '/app' in production, '' in local dev).
 * Used for raw `window.location.href` navigations that bypass Next.js router.
 */
export function getBasePath(): string {
  return process.env.NEXT_PUBLIC_BASE_PATH || ''
}

function getLocaleHeader(): string {
  if (typeof window === 'undefined') return LOCALE_TAGS.en
  const stored = window.localStorage.getItem('locale')
  const locale = isSupportedLocale(stored) ? stored : DEFAULT_LOCALE
  return LOCALE_TAGS[locale]
}

function availabilityFailoverMessage(): string {
  return redirectToBackupOrigin()
    ? 'Primary domain unavailable. Switching to backup domain...'
    : 'Service temporarily unavailable'
}

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    // In production Docker: NEXT_PUBLIC_API_BASE=/app/api (baked at build time)
    // In local dev: defaults to /api (proxied by next.config.js rewrites)
    return process.env.NEXT_PUBLIC_API_BASE || '/api'
  }
  const tradingEngineUrl = process.env.TRADING_ENGINE_URL
  if (tradingEngineUrl) {
    return `${tradingEngineUrl.replace(/\/$/, '')}/api`
  }
  return process.env.NEXT_PUBLIC_SYSTEM_API_URL || 'http://127.0.0.1:8002/api'
}

// ---------------------------------------------------------------------------
// Landing backend (for auth only)
// ---------------------------------------------------------------------------

function getLandingApiUrl(): string {
  if (typeof window !== 'undefined') {
    // In production: /api/v1 (nginx → landing-backend)
    // In local dev: /landing-api/v1 (next.config.js rewrite → landing-backend)
    return process.env.NEXT_PUBLIC_LANDING_API_URL || '/landing-api/v1'
  }
  return process.env.LANDING_API_URL || 'http://127.0.0.1:8000/api/v1'
}

// ---------------------------------------------------------------------------
// Token management
// New sessions rely on HttpOnly cookies. sessionStorage reads remain as a
// temporary compatibility fallback for legacy sessions until users re-login.
// ---------------------------------------------------------------------------

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem('access_token')
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem('refresh_token')
}

export function setTokens(access: string, refresh: string) {
  void access
  void refresh
  clearTokens()
}

export function clearTokens() {
  if (typeof window === 'undefined') return
  sessionStorage.removeItem('access_token')
  sessionStorage.removeItem('refresh_token')
}

export function isLoggedIn(): boolean {
  return !!getAccessToken()
}

// ---------------------------------------------------------------------------
// Generic request helper
// ---------------------------------------------------------------------------

async function refreshAccessToken(): Promise<boolean> {
  const rt = getRefreshToken()
  try {
    const base = getApiBaseUrl()
    const res = await fetch(`${base}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      },
      body: JSON.stringify(rt ? { refresh_token: rt } : {}),
    })
    if (shouldFailoverStatus(res.status)) {
      availabilityFailoverMessage()
      return false
    }
    if (!res.ok) return false
    await res.json().catch(() => null)
    clearTokens()
    return true
  } catch (err) {
    if (shouldFailoverNetworkError(err)) {
      availabilityFailoverMessage()
    }
    return false
  }
}

// Debounce 401 handling: prevent multiple concurrent requests from all
// clearing tokens and triggering redundant redirects
let _clearing401 = false

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  retry = true,
): Promise<{ data?: T; error?: string }> {
  try {
    const base = getApiBaseUrl()
    const token = getAccessToken()
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept-Language': getLocaleHeader(),
      ...(options.headers as Record<string, string>),
    }
    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    const res = await fetch(`${base}${endpoint}`, {
      ...options,
      credentials: 'include',
      headers,
    })

    if (shouldFailoverStatus(res.status)) {
      return { error: availabilityFailoverMessage() }
    }

    if (res.status === 401 && retry) {
      const ok = await refreshAccessToken()
      if (ok) return apiRequest<T>(endpoint, options, false)
      // Only clear tokens once (prevent race between concurrent requests)
      if (!_clearing401) {
        _clearing401 = true
        clearTokens()
        void logoutSession()
        // Redirect to login via hard reload so AuthProvider re-initializes
        const bp = getBasePath()
        if (typeof window !== 'undefined' && !window.location.pathname.endsWith('/login')) {
          window.location.href = `${bp}/login`
        }
        setTimeout(() => { _clearing401 = false }, 2000)
      }
      return { error: 'Authentication expired, please login again' }
    }

    let data: any
    try {
      data = await res.json()
    } catch {
      return { error: `Server error (${res.status})` }
    }
    if (!res.ok) {
      // 兼容 FastAPI (data.detail) 和 Rust Axum (data.error.message) 两种错误格式
      const errorMsg = data.detail || data.error?.message || data.message || `Request failed (${res.status})`
      return { error: errorMsg }
    }
    return { data }
  } catch (err: any) {
    if (shouldFailoverNetworkError(err)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: err.message || 'Network error' }
  }
}

// ---------------------------------------------------------------------------
// SSO exchange through the browser-facing auth surface.
// ---------------------------------------------------------------------------

export async function exchangeSSOCode(code: string) {
  try {
    const base = getApiBaseUrl()
    const res = await fetch(`${base}/auth/exchange-sso`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      },
      body: JSON.stringify({ code }),
    })
    if (shouldFailoverStatus(res.status)) {
      return { error: availabilityFailoverMessage() }
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return { error: err.detail || 'SSO code exchange failed' }
    }
    const data = await res.json()
    return { data }
  } catch (err: any) {
    if (shouldFailoverNetworkError(err)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: err.message }
  }
}

// ---------------------------------------------------------------------------
// Direct login through `/api/auth/*` on the browser-facing API surface.
// ---------------------------------------------------------------------------

export async function directLogin(email: string, password: string) {
  try {
    const base = getApiBaseUrl()
    const res = await fetch(`${base}/auth/login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      },
      body: JSON.stringify({ email, password }),
    })
    if (shouldFailoverStatus(res.status)) {
      return { error: availabilityFailoverMessage() }
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return { error: err.detail || `登录失败 (${res.status})` }
    }
    const data = await res.json()
    return { data }
  } catch (err: any) {
    if (shouldFailoverNetworkError(err)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: err.message || '网络错误' }
  }
}

export async function devLogin(email?: string) {
  try {
    const base = getApiBaseUrl()
    const res = await fetch(`${base}/auth/dev-login`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'Accept-Language': getLocaleHeader(),
      },
      body: JSON.stringify({ email: email || 'admin@oioption.com' }),
    })
    if (shouldFailoverStatus(res.status)) {
      return { error: availabilityFailoverMessage() }
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return { error: err.detail || `Dev login 失败 (${res.status})` }
    }
    const data = await res.json()
    return { data }
  } catch (err: any) {
    if (shouldFailoverNetworkError(err)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: err.message || '网络错误' }
  }
}

export async function getSession<T = any>() {
  try {
    const base = getApiBaseUrl()
    const token = getAccessToken()
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
    const res = await fetch(`${base}/auth/session`, {
      method: 'GET',
      credentials: 'include',
      headers,
    })
    if (shouldFailoverStatus(res.status)) {
      return { error: availabilityFailoverMessage() }
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      return { error: err.detail || `Session check failed (${res.status})` }
    }
    const data = await res.json()
    clearTokens()
    return { data: data as T }
  } catch (err: any) {
    if (shouldFailoverNetworkError(err)) {
      return { error: availabilityFailoverMessage() }
    }
    return { error: err.message || 'Network error' }
  }
}

export async function logoutSession() {
  try {
    const base = getApiBaseUrl()
    await fetch(`${base}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
    })
  } finally {
    clearTokens()
  }
}
