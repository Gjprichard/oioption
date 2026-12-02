const PRIMARY_DOMAIN = process.env.NEXT_PUBLIC_PRIMARY_DOMAIN || 'oioption.com'
const BACKUP_DOMAIN = process.env.NEXT_PUBLIC_BACKUP_DOMAIN || 'heidegger.it.com'
const DOMAIN_FAILOVER_ENABLED = process.env.NEXT_PUBLIC_ENABLE_DOMAIN_FAILOVER === 'true'

let failoverTriggered = false

function isKnownRuntimeHost(hostname: string): boolean {
  return hostname === PRIMARY_DOMAIN || hostname === BACKUP_DOMAIN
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
