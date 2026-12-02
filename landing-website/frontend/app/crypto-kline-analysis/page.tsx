import KlineAnalysisPage from '@/components/market/KlineAnalysisPage'
import { PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

export const dynamic = 'force-dynamic'

export function generateMetadata() {
  return buildRequestPageMetadata(PAGE_SEO.cryptoKlineAnalysis)
}

export default function CryptoKlineAnalysisPage() {
  return <KlineAnalysisPage />
}
