import { zh } from './zh'
import { en } from './en'
import { ko } from './ko'
import { ja } from './ja'
import { es } from './es'
import { fr } from './fr'
import { ru } from './ru'
import { pt } from './pt'

export type Messages = typeof zh
export const SUPPORTED_LOCALES = ['zh', 'en', 'ko', 'ja', 'es', 'fr', 'ru', 'pt'] as const
export type Locale = (typeof SUPPORTED_LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'

export const LOCALE_LABELS: Record<Locale, string> = {
  zh: '中文',
  en: 'English',
  ko: '한국어',
  ja: '日本語',
  es: 'Español',
  fr: 'Français',
  ru: 'Русский',
  pt: 'Português',
}

export const LOCALE_TAGS: Record<Locale, string> = {
  zh: 'zh-CN',
  en: 'en-US',
  ko: 'ko-KR',
  ja: 'ja-JP',
  es: 'es-ES',
  fr: 'fr-FR',
  ru: 'ru-RU',
  pt: 'pt-BR',
}

export const LOCALE_MESSAGES: Record<Locale, Messages> = {
  zh,
  en,
  ko,
  ja,
  es,
  fr,
  ru,
  pt,
}

export function isSupportedLocale(value: string | null | undefined): value is Locale {
  return !!value && SUPPORTED_LOCALES.includes(value as Locale)
}

export function detectPreferredLocale(languages: readonly string[] = []): Locale {
  for (const raw of languages) {
    const normalized = raw.toLowerCase().replace('_', '-')
    const exact = normalized as Locale
    if (isSupportedLocale(exact)) return exact

    const prefix = normalized.split('-')[0]
    if (isSupportedLocale(prefix)) return prefix
  }

  return DEFAULT_LOCALE
}
