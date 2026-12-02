import { renderInsightsRoutePage } from '@/components/insights/InsightsRoutePage'
import { getRequestLocale } from '@/lib/request-locale'
import { PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

export function generateMetadata() {
  return buildRequestPageMetadata(PAGE_SEO.insights)
}

export const dynamic = 'force-dynamic'

export default async function InsightsPage() {
  const locale = await getRequestLocale()
  return renderInsightsRoutePage(locale, 'daily_research')
}
