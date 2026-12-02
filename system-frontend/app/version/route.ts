import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

function releaseValue(name: string): string {
  const value = process.env[name]?.trim()
  return value || 'unknown'
}

export function GET() {
  const gitSha = releaseValue('APP_RELEASE_GIT_SHA')
  const buildDate = releaseValue('APP_RELEASE_BUILD_DATE')

  return NextResponse.json(
    {
      component: 'system-frontend',
      git_sha: gitSha,
      build_date: buildDate,
    },
    {
      headers: {
        'Cache-Control': 'no-store',
        'X-Release-Component': 'system-frontend',
        'X-Release-Git-Sha': gitSha,
        'X-Release-Build-Date': buildDate,
      },
    },
  )
}
