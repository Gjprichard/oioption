import type { Metadata } from 'next'
import UsEquityOptionsPage from '@/components/market/UsEquityOptionsPage'
import { PAGE_SEO } from '@/lib/seo'

export const metadata: Metadata = {
  title: `${PAGE_SEO.usEquityOptions.title} | OIOption`,
  description: PAGE_SEO.usEquityOptions.description,
}

export default function Page() {
  return <UsEquityOptionsPage />
}
