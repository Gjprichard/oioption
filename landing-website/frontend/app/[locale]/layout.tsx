import { notFound } from 'next/navigation'
import { I18nProvider } from '@/lib/i18n'
import { isSupportedLocale } from '@/lib/locales/config'

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ locale: string }>
}) {
  const resolvedParams = await params
  if (!isSupportedLocale(resolvedParams.locale)) {
    notFound()
  }

  return (
    <I18nProvider initialLocale={resolvedParams.locale} routeLocaleLocked>
      {children}
    </I18nProvider>
  )
}
