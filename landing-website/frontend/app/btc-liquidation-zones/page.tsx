import PublicDataSnapshotPage from '@/components/seo/PublicDataSnapshotPage'
import { PAGE_SEO } from '@/lib/seo'
import { buildRequestPageMetadata } from '@/lib/seo-request'

export const dynamic = 'force-dynamic'

export function generateMetadata() {
  return buildRequestPageMetadata(PAGE_SEO.btcLiquidationZones)
}

export default function BtcLiquidationZonesPage() {
  return <PublicDataSnapshotPage pageKey="btcLiquidationZones" />
}
