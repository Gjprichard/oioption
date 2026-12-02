'use client'

import Image from 'next/image'
import { useAuth } from '@/lib/auth'
import { useTranslation } from '@/lib/i18n'
import { useState } from 'react'
import { directLogin, devLogin, getBasePath } from '@/lib/api'

/**
 * Login page - supports 3 modes:
 *
 * 1. SSO redirect:  /login?code=xxx  (from landing website)
 * 2. Direct login:  email + password form  (calls system-backend → landing-backend)
 * 3. Dev bypass:    one-click dev login  (DEV_MODE=true on backend)
 */
export default function LoginPage() {
  const { loading } = useAuth()
  const { t } = useTranslation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [devError, setDevError] = useState('')

  // If already logged in, redirect (disabled to prevent loop with auth.tsx)
  // useEffect(() => {
  //   if (!loading && user) {
  //     router.push('/dashboard')
  //   }
  // }, [user, loading, router])

  // --- Direct login handler ---
  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { data, error: err } = await directLogin(email, password)
      if (err) {
        setError(err)
        return
      }
      if (data) window.location.href = `${getBasePath()}/dashboard`
    } finally {
      setSubmitting(false)
    }
  }

  // --- Dev login handler ---
  async function handleDevLogin() {
    setDevError('')
    setSubmitting(true)
    try {
      const { data, error: err } = await devLogin()
      if (err) {
        setDevError(err)
        return
      }
      if (data) window.location.href = `${getBasePath()}/dashboard`
    } finally {
      setSubmitting(false)
    }
  }

  // --- Loading state ---
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-main flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-accent rounded-full animate-spin mx-auto mb-6" />
          <h2 className="text-xl font-bold text-white mb-2">{t('auth.authenticating')}</h2>
          <p className="text-text-secondary text-sm">{t('topBar.authenticatingSso')}</p>
        </div>
      </div>
    )
  }

  // --- Login form ---
  return (
    <div className="min-h-screen bg-gradient-main flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        {/* Logo & Title */}
        <div className="text-center mb-8">
          <div className="w-20 h-20 mx-auto mb-4 rounded-2xl bg-gradient-header flex items-center justify-center shadow-glow-lg overflow-hidden">
            <Image src="/logo.png" alt="OIOption" width={64} height={64} className="rounded-lg" />
          </div>
          <h1 className="text-2xl font-bold text-white">OIOption</h1>
          <p className="text-text-secondary text-sm mt-1">{t('auth.systemName')}</p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-border-primary bg-bg-card backdrop-blur-sm p-8 shadow-glow">
          <h2 className="text-lg font-semibold text-white mb-6 text-center">{t('auth.systemLogin')}</h2>

          <form onSubmit={handleLogin} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-text-secondary text-sm mb-1.5">{t('auth.email')}</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={t('auth.emailPlaceholder')}
                className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-border-primary
                           text-text-primary placeholder-text-muted text-sm
                           focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                           transition-colors"
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-text-secondary text-sm mb-1.5">{t('auth.password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder={t('auth.passwordPlaceholder')}
                className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-border-primary
                           text-text-primary placeholder-text-muted text-sm
                           focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary
                           transition-colors"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="px-4 py-2.5 rounded-xl bg-red-900/30 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-button text-white font-semibold text-sm
                         hover:opacity-90 active:scale-[0.98] transition-all
                         disabled:opacity-50 disabled:cursor-not-allowed shadow-glow"
            >
              {submitting ? t('auth.logging') : t('auth.login')}
            </button>
          </form>

          {/* Dev Login - Hidden in production (DEV_MODE=false) */}
        </div>
      </div>
    </div>
  )
}
