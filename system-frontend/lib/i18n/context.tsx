'use client'

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import {
  DEFAULT_LOCALE,
  isSupportedLocale,
  LOCALE_MESSAGES,
  type Locale,
} from './config'

// ─── Types ────────────────────────────────────────────────────────────────────

interface I18nContextType {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: TranslateFunction
}

type TranslateFunction = (key: string, params?: Record<string, string | number>) => string

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Resolve a dot-notation key from nested object */
function resolve(obj: any, path: string): string | undefined {
  const parts = path.split('.')
  let current = obj
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined
    current = current[part]
  }
  return typeof current === 'string' ? current : undefined
}

/** Replace {param} placeholders in a string */
function interpolate(template: string, params?: Record<string, string | number>): string {
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    return params[key] !== undefined ? String(params[key]) : `{${key}}`
  })
}

// ─── Storage ──────────────────────────────────────────────────────────────────

function getStoredLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE
  const stored = localStorage.getItem('locale')
  if (isSupportedLocale(stored)) return stored
  return DEFAULT_LOCALE
}

function storeLocale(locale: Locale) {
  if (typeof window === 'undefined') return
  localStorage.setItem('locale', locale)
}

// ─── Context ──────────────────────────────────────────────────────────────────

const I18nContext = createContext<I18nContextType>({
  locale: DEFAULT_LOCALE,
  setLocale: () => {},
  t: (key) => key,
})

// ─── Provider ─────────────────────────────────────────────────────────────────

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(getStoredLocale)

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale)
    storeLocale(newLocale)
    // Update html lang attribute
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLocale
    }
  }, [])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale
    }
  }, [locale])

  const t: TranslateFunction = useCallback(
    (key: string, params?: Record<string, string | number>) => {
      const value = resolve(LOCALE_MESSAGES[locale], key)
      if (value === undefined) {
        // Fallback: try Chinese, then return key
        const fallback = resolve(LOCALE_MESSAGES.en, key) ?? resolve(LOCALE_MESSAGES.zh, key)
        if (fallback !== undefined) return interpolate(fallback, params)
        return key
      }
      return interpolate(value, params)
    },
    [locale],
  )

  const contextValue = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  )

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  )
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** Get the current locale and translation function */
export function useTranslation() {
  return useContext(I18nContext)
}

/** Get only the locale */
export function useLocale(): Locale {
  return useContext(I18nContext).locale
}
