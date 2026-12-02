import { renderInsightsRoutePage } from '@/components/insights/InsightsRoutePage'
import { getInsightPillarPage } from '@/lib/insights'
import { getRequestLocale } from '@/lib/request-locale'
import { buildLocalizedPageMetadata } from '@/lib/seo-request'

export async function generateMetadata() {
  const locale = await getRequestLocale()
  return buildLocalizedPageMetadata(getInsightPillarPage(locale, 'us_equity_research'), locale)
}

export const dynamic = 'force-dynamic'

export default async function UsEquityResearchPage() {
  const locale = await getRequestLocale()
  return renderInsightsRoutePage(locale, 'us_equity_research')
}
