import { buildResearchIndexJson } from '@/lib/machine-readable'

export const dynamic = 'force-dynamic'

export async function GET() {
  const body = await buildResearchIndexJson()

  return Response.json(body, {
    headers: {
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}
