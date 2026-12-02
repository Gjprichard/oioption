import type { Metadata } from 'next'
import CryptoMarketIntelligencePage from '@/components/seo/CryptoMarketIntelligencePage'
import { buildRequestPageMetadata } from '@/lib/seo-request'
import { PAGE_SEO } from '@/lib/seo'

export function generateMetadata(): Promise<Metadata> {
  return buildRequestPageMetadata(PAGE_SEO.cryptoMarketIntelligence)
}

export default function Page() {
  return <CryptoMarketIntelligencePage />
}
