import { cookies, headers } from 'next/headers'
import { DEFAULT_LOCALE, isSupportedLocale, type Locale } from '@/lib/locales/config'
import {
  REQUEST_LOCALE_COOKIE,
  REQUEST_LOCALE_HEADER,
  REQUEST_LOCALE_PREFIX_COOKIE,
  REQUEST_LOCALE_PREFIX_HEADER,
  REQUEST_PATHNAME_COOKIE,
  REQUEST_PATHNAME_HEADER,
  normalizePathname,
} from '@/lib/locale-routing'

export async function getRequestLocale(): Promise<Locale> {
  const cookieStore = await cookies() as unknown as {
    get(name: string): { value?: string } | undefined
  }
  const headerStore = await headers() as unknown as {
    get(name: string): string | null
  }
  const cookieLocale = cookieStore.get(REQUEST_LOCALE_COOKIE)?.value
  if (isSupportedLocale(cookieLocale)) {
    return cookieLocale
  }

  const value = headerStore.get(REQUEST_LOCALE_HEADER)
  return isSupportedLocale(value) ? value : DEFAULT_LOCALE
}

export async function getRequestPathname() {
  const cookieStore = await cookies() as unknown as {
    get(name: string): { value?: string } | undefined
  }
  const headerStore = await headers() as unknown as {
    get(name: string): string | null
  }
  const cookiePathname = cookieStore.get(REQUEST_PATHNAME_COOKIE)?.value
  if (cookiePathname) {
    return normalizePathname(decodeURIComponent(cookiePathname))
  }

  return normalizePathname(headerStore.get(REQUEST_PATHNAME_HEADER) || '/')
}

export async function hasRequestLocalePrefix() {
  const cookieStore = await cookies() as unknown as {
    get(name: string): { value?: string } | undefined
  }
  const headerStore = await headers() as unknown as {
    get(name: string): string | null
  }
  const cookieFlag = cookieStore.get(REQUEST_LOCALE_PREFIX_COOKIE)?.value
  if (cookieFlag) {
    return cookieFlag === '1'
  }

  return headerStore.get(REQUEST_LOCALE_PREFIX_HEADER) === '1'
}
