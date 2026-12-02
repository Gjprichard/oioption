import 'server-only'

import type { Metadata } from 'next'
import { DEFAULT_LOCALE, LOCALE_TAGS, type Locale } from '@/lib/locales/config'
import type { SeoPageConfig } from '@/lib/seo'
import { DEFAULT_OG_IMAGE, absoluteUrl, titleWithBrand } from '@/lib/seo'
import { localizePath } from '@/lib/locale-routing'
import { getCanonicalLocaleForRoute, getSupportedLocalesForRoute } from '@/lib/public-locale-coverage'
import { getRequestLocale } from '@/lib/request-locale'

export async function getRequestCanonicalUrl(path: string) {
  return getLocalizedCanonicalUrl(path, await getRequestLocale())
}

export function getRequestLanguageAlternates(path: string) {
  return getLocalizedLanguageAlternates(path)
}

export function getLocalizedCanonicalUrl(path: string, locale: Locale) {
  return absoluteUrl(localizePath(path, getCanonicalLocaleForRoute(path, locale)))
}

export function getLocalizedLanguageAlternates(path: string) {
  return getLocalizedLanguageAlternatesForLocales(path, getSupportedLocalesForRoute(path))
}

export function getLocalizedLanguageAlternatesForLocales(path: string, locales: readonly Locale[]) {
  const defaultLocale = locales.includes(DEFAULT_LOCALE) ? DEFAULT_LOCALE : locales[0] ?? DEFAULT_LOCALE
  const alternates = Object.fromEntries(
    locales.map((locale) => [LOCALE_TAGS[locale], localizePath(path, locale)])
  )
  return Object.fromEntries(
    [
      ...Object.entries(alternates),
      ['x-default', localizePath(path, defaultLocale)],
    ].map(([hrefLang, href]) => [hrefLang, absoluteUrl(href)])
  )
}

export async function buildRequestPageMetadata(page: SeoPageConfig): Promise<Metadata> {
  return buildLocalizedPageMetadata(page, await getRequestLocale())
}

export function buildLocalizedPageMetadata(page: SeoPageConfig, locale: Locale): Metadata {
  const pageTitle = titleWithBrand(page.title)
  const canonical = getLocalizedCanonicalUrl(page.path, locale)
  const openGraphLocale = LOCALE_TAGS[locale].replace('-', '_')
  const alternateOpenGraphLocales = getSupportedLocalesForRoute(page.path)
    .filter((supportedLocale) => supportedLocale !== locale)
    .map((supportedLocale) => LOCALE_TAGS[supportedLocale].replace('-', '_'))

  return {
    title: pageTitle,
    description: page.description,
    robots: page.noindex
      ? {
          index: false,
          follow: false,
          nocache: true,
          googleBot: {
            index: false,
            follow: false,
            noimageindex: true,
          },
        }
      : {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
            'max-video-preview': -1,
          },
        },
    alternates: {
      canonical,
      languages: getLocalizedLanguageAlternates(page.path),
    },
    openGraph: {
      title: pageTitle,
      description: page.description,
      url: canonical,
      locale: openGraphLocale,
      alternateLocale: alternateOpenGraphLocales,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
      title: pageTitle,
      description: page.description,
      images: [DEFAULT_OG_IMAGE],
    },
  }
}
