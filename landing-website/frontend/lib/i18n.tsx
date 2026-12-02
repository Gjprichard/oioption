'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_LOCALE,
  LOCALE_MESSAGES,
  LOCALE_TAGS,
  type Locale,
  type Messages,
} from './locales/config'

interface I18nContextValue {
  locale: Locale
  localeTag: string
  setLocale: (locale: Locale) => void
  t: (path: string, params?: Record<string, string | number>) => string
  messages: Messages
}

const I18nContext = createContext<I18nContextValue | null>(null)

function persistLocale(value: Locale) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('locale', value)
  }
  if (typeof document !== 'undefined') {
    document.documentElement.lang = value
    document.cookie = `locale=${value}; Path=/; Max-Age=31536000; SameSite=Lax`
  }
}

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
  routeLocaleLocked = false,
}: {
  children: React.ReactNode
  initialLocale?: Locale
  routeLocaleLocked?: boolean
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale)

  useEffect(() => {
    if (routeLocaleLocked) {
      setLocaleState(initialLocale)
      persistLocale(initialLocale)
      return
    }

    setLocaleState(initialLocale)
    persistLocale(initialLocale)
  }, [initialLocale, routeLocaleLocked])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  const setLocale = (value: Locale) => {
    setLocaleState(value)
    persistLocale(value)
  }

  const t = (path: string, params?: Record<string, string | number>) => {
    const keys = path.split('.')
    const resolve = (loc: Locale) => {
      let res: any = LOCALE_MESSAGES[loc]
      for (const key of keys) {
        res = res?.[key]
        if (res === undefined) break
      }
      return res
    }

    let result: any = resolve(locale) ?? resolve(DEFAULT_LOCALE)

    if (typeof result === 'string' && params) {
      Object.entries(params).forEach(([k, v]) => {
        result = result.replace(`{${k}}`, String(v))
      })
    }
    return typeof result === 'string' ? result : path
  }

  const value = useMemo(
    () => ({
      locale,
      localeTag: LOCALE_TAGS[locale],
      setLocale,
      t,
      messages: LOCALE_MESSAGES[locale],
    }),
    [locale]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const ctx = useContext(I18nContext)
  if (!ctx) {
    throw new Error('useI18n must be used within I18nProvider')
  }
  return ctx
}
