const PRIMARY_DOMAIN = process.env.NEXT_PUBLIC_PRIMARY_DOMAIN || 'oioption.com'
const BACKUP_DOMAIN = process.env.NEXT_PUBLIC_BACKUP_DOMAIN || 'heidegger.it.com'
const PRIMARY_SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || `https://${PRIMARY_DOMAIN}`
const BACKUP_SITE_URL = process.env.NEXT_PUBLIC_BACKUP_SITE_URL || `https://${BACKUP_DOMAIN}`
const SYSTEM_PATH = '/app'
const DOMAIN_FAILOVER_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DOMAIN_FAILOVER === 'true'

let failoverTriggered = false

function isKnownRuntimeHost(hostname: string): boolean {
  return hostname === PRIMARY_DOMAIN || hostname === BACKUP_DOMAIN
}

function normalizedOrigin(rawUrl: string): string {
  const url = new URL(rawUrl)
  url.pathname = ''
  url.search = ''
  url.hash = ''
  return url.toString().replace(/\/$/, '')
}

export function getPreferredSiteOrigin(): string {
  if (typeof window !== 'undefined' && isKnownRuntimeHost(window.location.hostname)) {
    return window.location.origin
  }

  return normalizedOrigin(PRIMARY_SITE_URL)
}

export function normalizeSystemUrl(rawUrl?: string): string {
  const fallback = new URL(SYSTEM_PATH, getPreferredSiteOrigin())

  if (!rawUrl) return fallback.toString()

  try {
    const url = new URL(rawUrl, fallback)

    if (
      typeof window !== 'undefined' &&
      isKnownRuntimeHost(window.location.hostname) &&
      isKnownRuntimeHost(url.hostname)
    ) {
      url.protocol = window.location.protocol
      url.host = window.location.host
    }

    if (!url.pathname || url.pathname === '/') {
      url.pathname = SYSTEM_PATH
    }

    url.search = ''
    url.hash = ''
    return url.toString()
  } catch {
    return fallback.toString()
  }
}

export function shouldFailoverStatus(status: number): boolean {
  return DOMAIN_FAILOVER_ENABLED && (status === 502 || status === 503 || status === 504)
}

export function shouldFailoverNetworkError(error: unknown): boolean {
  if (!DOMAIN_FAILOVER_ENABLED) return false
  if (!error) return false
  const message = error instanceof Error ? error.message : String(error)
  const normalized = message.toLowerCase()
  return (
    normalized.includes('failed to fetch') ||
    normalized.includes('fetch failed') ||
    normalized.includes('networkerror') ||
    normalized.includes('network request failed') ||
    normalized.includes('load failed')
  )
}

export function redirectToBackupOrigin(): boolean {
  if (!DOMAIN_FAILOVER_ENABLED || typeof window === 'undefined' || failoverTriggered) return false
  if (!isKnownRuntimeHost(window.location.hostname) || window.location.hostname !== PRIMARY_DOMAIN) {
    return false
  }

  const nextUrl = new URL(window.location.href)
  nextUrl.protocol = 'https:'
  nextUrl.hostname = BACKUP_DOMAIN
  nextUrl.port = ''

  failoverTriggered = true
  window.location.replace(nextUrl.toString())
  return true
}
