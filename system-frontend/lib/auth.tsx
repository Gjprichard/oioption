'use client'

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react'
import { useRouter, usePathname } from 'next/navigation'
import {
  clearTokens,
  exchangeSSOCode,
  apiRequest,
  getSession,
  logoutSession,
} from '@/lib/api'
import {
  ADMIN_ONLY_FEATURES,
  FEATURE_PLAN_REQUIREMENTS,
  isFeatureDenied,
  type PlanType,
} from '@/lib/feature-access'

// ─── Types ────────────────────────────────────────────────────────────────────

interface User {
  user_id: string | number
  email: string
  plan_type: string
  is_admin: boolean
  expiry_date?: string
  days_to_expiry?: number
  feature_denylist?: string[]
}

interface AuthCtx {
  user: User | null
  loading: boolean
  logout: () => void
  /** Check if user has admin role */
  isAdmin: boolean
  /** Check if user has a specific plan level or above */
  hasPlan: (minPlan: PlanType) => boolean
  /** Check if user can access a feature */
  canAccess: (feature: string) => boolean
}

// ─── Plan Hierarchy ───────────────────────────────────────────────────────────

const PLAN_LEVELS: Record<string, number> = {
  free: 0,
  basic: 0,
  pro: 1,
  professional: 1,
  enterprise: 2,
}

// ─── Context ──────────────────────────────────────────────────────────────────

const AuthContext = createContext<AuthCtx>({
  user: null,
  loading: true,
  logout: () => {},
  isAdmin: false,
  hasPlan: () => false,
  canAccess: () => true,
})

export function useAuth() {
  return useContext(AuthContext)
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const pathname = usePathname()

  const logout = useCallback(() => {
    clearTokens()
    void logoutSession()
    setUser(null)
    router.push('/login')
  }, [router])

  // On mount, check for SSO code or existing token
  useEffect(() => {
    async function init() {
      // Check for SSO code on ANY page (landing-backend may redirect to / or /login)
      // Support both "code" and "sso_code" parameter names
      const params = new URLSearchParams(window.location.search)
      const ssoCode = params.get('code') || params.get('sso_code')
      if (ssoCode) {
        // Remove code from URL immediately to prevent re-processing
        window.history.replaceState({}, '', pathname)
        console.log('[Auth] Exchanging SSO code...')
        const { error } = await exchangeSSOCode(ssoCode)
        if (error) {
          console.warn('[Auth] SSO exchange failed:', error)
        } else {
          console.log('[Auth] SSO exchange successful')
        }
      }

      const { data: session, error: sessionError } = await getSession<User>()
      if (sessionError) {
        // Also try the simpler ping — if that fails too, it's a network issue
        const { error: pingError } = await apiRequest<any>('/ping')
        if (pingError) {
          console.warn('[Auth] Backend unreachable:', pingError)
        } else {
          console.warn('[Auth] Session rejected by backend:', sessionError)
        }
        clearTokens()
        setUser(null)
        setLoading(false)
        if (pathname !== '/login') {
          router.push('/login')
        }
        return
      }

      setUser(session || null)
      setLoading(false)

      // Redirect from login to dashboard if already logged in
      if (pathname === '/login') {
        router.push('/dashboard')
      }
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ── Permission helpers ──────────────────────────────────────────────────────

  const isAdmin = useMemo(() => user?.is_admin === true, [user])

  const hasPlan = useCallback(
    (minPlan: PlanType): boolean => {
      if (!user) return false
      const userLevel = PLAN_LEVELS[user.plan_type?.toLowerCase()] ?? 0
      const requiredLevel = PLAN_LEVELS[minPlan] ?? 0
      return userLevel >= requiredLevel
    },
    [user],
  )

  const canAccess = useCallback(
    (feature: string): boolean => {
      if (!user) return false
      if (isFeatureDenied(user.feature_denylist, feature)) return false
      // Admin can access everything
      if (user.is_admin) return true
      // Check admin-only features
      if (ADMIN_ONLY_FEATURES.has(feature)) return false
      // Check plan requirements
      const requiredPlan = FEATURE_PLAN_REQUIREMENTS[feature]
      if (requiredPlan) return hasPlan(requiredPlan)
      // Default: allow
      return true
    },
    [user, hasPlan],
  )

  const contextValue = useMemo(
    () => ({ user, loading, logout, isAdmin, hasPlan, canAccess }),
    [user, loading, logout, isAdmin, hasPlan, canAccess],
  )

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}
