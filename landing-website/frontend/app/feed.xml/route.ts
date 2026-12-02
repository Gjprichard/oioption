import { buildFeedXml } from '@/lib/machine-readable'

export const dynamic = 'force-dynamic'

export async function GET() {
  const body = await buildFeedXml()

  return new Response(body, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
