import 'server-only'

import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isAllowedAdminSession } from '@/lib/admin-access'
import { getRequestPathname } from '@/lib/request-locale'

interface AdminDashboardSession {
  email: string
  name: string
  is_admin: boolean
  is_active: boolean
  has_active_license: boolean
  system_url: string
}

function getServerApiBaseUrls(): string[] {
  const values = [
    process.env.LANDING_BACKEND_URL?.trim() ? `${process.env.LANDING_BACKEND_URL.trim().replace(/\/+$/, '')}/api/v1` : '',
    process.env.NEXT_PUBLIC_API_URL?.trim(),
    'http://landing-backend:8000/api/v1',
    'http://127.0.0.1:8000/api/v1',
    'http://localhost:8000/api/v1',
  ].filter(Boolean) as string[]

  return Array.from(new Set(values.map((value) => value.replace(/\/+$/, ''))))
}

async function serializeCookies() {
  const cookieStore = await cookies() as unknown as {
    getAll(): Array<{ name: string; value: string }>
  }
  const jar = cookieStore.getAll()
  if (!jar.length) {
    return ''
  }

  return jar.map((item) => `${item.name}=${item.value}`).join('; ')
}

async function fetchAdminDashboard(): Promise<AdminDashboardSession | null> {
  const cookieHeader = await serializeCookies()
  if (!cookieHeader) {
    return null
  }

  const headerStore = await headers() as unknown as {
    get(name: string): string | null
  }
  const acceptLanguage = headerStore.get('accept-language') || 'en'

  for (const baseUrl of getServerApiBaseUrls()) {
    try {
      const response = await fetch(`${baseUrl}/user/dashboard`, {
        headers: {
          Cookie: cookieHeader,
          'Accept-Language': acceptLanguage,
        },
        cache: 'no-store',
      })

      if (response.status === 401 || response.status === 403) {
        return null
      }

      if (!response.ok) {
        continue
      }

      return response.json()
    } catch {
      continue
    }
  }

  return null
}

async function buildLoginRedirectTarget() {
  const pathname = await getRequestPathname()
  if (!pathname || pathname === '/') {
    return '/login'
  }

  return `/login?next=${encodeURIComponent(pathname)}`
}

export async function requireAdminSession() {
  const session = await fetchAdminDashboard()
  if (!isAllowedAdminSession(session)) {
    redirect(await buildLoginRedirectTarget())
  }

  return session
}
