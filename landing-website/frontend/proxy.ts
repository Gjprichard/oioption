import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  REQUEST_LOCALE_HEADER,
  REQUEST_LOCALE_PREFIX_HEADER,
  REQUEST_PATHNAME_HEADER,
  stripLocalePrefix,
} from '@/lib/locale-routing'
import { DEFAULT_LOCALE } from '@/lib/locales/config'

const BACKUP_DOMAIN = process.env.NEXT_PUBLIC_BACKUP_DOMAIN || 'heidegger.it.com'
const RELEASE_GIT_SHA = process.env.APP_RELEASE_GIT_SHA || 'unknown'
const RELEASE_BUILD_DATE = process.env.APP_RELEASE_BUILD_DATE || 'unknown'
const NOINDEX_PATHS = [
  '/admin',
  '/checkout',
  '/dashboard',
  '/docs',
  '/forgot-password',
  '/login',
  '/reset-password',
]

function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon') ||
    pathname.startsWith('/logo') ||
    pathname.startsWith('/screenshots/') ||
    pathname.match(/\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|txt|xml|json|map)$/i) !== null
  )
}

function applyReleaseHeaders(response: NextResponse): NextResponse {
  response.headers.set('X-Release-Component', 'landing-frontend')
  response.headers.set('X-Release-Git-Sha', RELEASE_GIT_SHA)
  response.headers.set('X-Release-Build-Date', RELEASE_BUILD_DATE)
  return response
}

export function proxy(request: NextRequest) {
  const host = request.headers.get('host')?.split(':')[0]?.toLowerCase()
  const { locale, pathname, hasLocalePrefix } = stripLocalePrefix(request.nextUrl.pathname)
  const requestHeaders = new Headers(request.headers)

  if (hasLocalePrefix && locale === DEFAULT_LOCALE) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = pathname
    return applyReleaseHeaders(NextResponse.redirect(redirectUrl, 308))
  }

  requestHeaders.set(REQUEST_LOCALE_HEADER, locale)
  requestHeaders.set(REQUEST_PATHNAME_HEADER, pathname)
  requestHeaders.set(REQUEST_LOCALE_PREFIX_HEADER, hasLocalePrefix ? '1' : '0')

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  if (NOINDEX_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  }

  if (host === BACKUP_DOMAIN && !isStaticAsset(request.nextUrl.pathname)) {
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
  }

  return applyReleaseHeaders(response)
}

export const config = {
  matcher: '/:path*',
}
