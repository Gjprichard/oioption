import { DEFAULT_LOCALE, LOCALE_TAGS, SUPPORTED_LOCALES, isSupportedLocale, type Locale } from '@/lib/locales/config'

export const REQUEST_LOCALE_HEADER = 'x-oi-locale'
export const REQUEST_PATHNAME_HEADER = 'x-oi-pathname'
export const REQUEST_LOCALE_PREFIX_HEADER = 'x-oi-locale-prefix'
export const REQUEST_LOCALE_COOKIE = 'oi_route_locale'
export const REQUEST_PATHNAME_COOKIE = 'oi_route_pathname'
export const REQUEST_LOCALE_PREFIX_COOKIE = 'oi_route_locale_prefix'

function splitHref(value: string) {
  const hashIndex = value.indexOf('#')
  const hash = hashIndex >= 0 ? value.slice(hashIndex) : ''
  const beforeHash = hashIndex >= 0 ? value.slice(0, hashIndex) : value
  const queryIndex = beforeHash.indexOf('?')
  const query = queryIndex >= 0 ? beforeHash.slice(queryIndex) : ''
  const pathname = queryIndex >= 0 ? beforeHash.slice(0, queryIndex) : beforeHash

  return {
    pathname,
    query,
    hash,
  }
}

export function normalizePathname(pathname: string) {
  if (!pathname || pathname === '/') {
    return '/'
  }

  const trimmed = pathname.startsWith('/') ? pathname : `/${pathname}`
  return trimmed.replace(/\/+$/, '') || '/'
}

export function stripLocalePrefix(pathname: string): {
  locale: Locale
  pathname: string
  hasLocalePrefix: boolean
} {
  const normalized = normalizePathname(pathname)
  const segments = normalized.split('/').filter(Boolean)
  const first = segments[0]

  if (!isSupportedLocale(first)) {
    return {
      locale: DEFAULT_LOCALE,
      pathname: normalized,
      hasLocalePrefix: false,
    }
  }

  const nextPathname = segments.length > 1 ? `/${segments.slice(1).join('/')}` : '/'

  return {
    locale: first,
    pathname: normalizePathname(nextPathname),
    hasLocalePrefix: true,
  }
}

export function localizePath(pathname: string, locale: Locale) {
  const normalized = normalizePathname(pathname)

  if (locale === DEFAULT_LOCALE) {
    return normalized
  }

  return normalized === '/' ? `/${locale}` : `/${locale}${normalized}`
}

export function localizeHref(href: string, locale: Locale) {
  if (
    !href ||
    href.startsWith('http://') ||
    href.startsWith('https://') ||
    href.startsWith('mailto:') ||
    href.startsWith('tel:') ||
    href.startsWith('#')
  ) {
    return href
  }

  const { pathname, query, hash } = splitHref(href)
  if (!pathname.startsWith('/')) {
    return href
  }

  const localizedPathname = localizePath(stripLocalePrefix(pathname).pathname, locale)
  return `${localizedPathname}${query}${hash}`
}

export function buildLanguageAlternates(pathname: string) {
  const normalized = stripLocalePrefix(pathname).pathname
  const alternates = Object.fromEntries(
    SUPPORTED_LOCALES.map((locale) => [LOCALE_TAGS[locale], localizePath(normalized, locale)])
  ) as Record<string, string>

  return {
    ...alternates,
    'x-default': localizePath(normalized, DEFAULT_LOCALE),
  }
}
