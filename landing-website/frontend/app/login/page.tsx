'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle, CheckCircle } from 'lucide-react'
import { getDashboardSession, login, verifyAccess, generateSSOCode } from '@/lib/api'
import { isAllowedAdminSession } from '@/lib/admin-access'
import { normalizeSystemUrl } from '@/lib/domain'
import { useI18n } from '@/lib/i18n'

function normalizeNextPath(value: string | null): string | null {
  if (!value) {
    return null
  }

  if (!value.startsWith('/')) {
    return null
  }

  if (value.startsWith('//')) {
    return null
  }

  return value
}

export default function LoginPage() {
  const { t } = useI18n()
  const searchParams = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const nextPath = normalizeNextPath(searchParams.get('next'))

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')
    setSuccess(false)

    if (!email || !password) {
      setError(t('login.errors.emptyFields'))
      setIsLoading(false)
      return
    }

    // 调用登录API
    const loginResult = await login({ email, password })
    
    if (loginResult.error) {
      setError(loginResult.error)
      setIsLoading(false)
      return
    }

    if (loginResult.data) {
      if (nextPath) {
        const sessionResult = await getDashboardSession()
        if (sessionResult.error || !isAllowedAdminSession(sessionResult.data)) {
          setError(t('login.errors.expired'))
          setIsLoading(false)
          return
        }

        setSuccess(true)
        setTimeout(() => {
          window.location.href = nextPath
        }, 300)
        return
      }

      // 验证访问权限
      const accessResult = await verifyAccess()
      
      if (accessResult.error) {
        setError(t('login.errors.expired'))
        setIsLoading(false)
        return
      }

      // 登录成功
      setSuccess(true)
      
      // 生成一次性SSO授权码并跳转到OIOption系统
      const systemUrl = normalizeSystemUrl(accessResult.data?.system_url)
      const ssoResult = await generateSSOCode(systemUrl)
      
      if (ssoResult.error) {
        // SSO授权码生成失败，回退到dashboard
        setTimeout(() => {
          window.location.href = '/dashboard'
        }, 1500)
        return
      }
      
      // 使用安全的一次性授权码跳转
      setTimeout(() => {
        window.location.href = ssoResult.data!.redirect_url
      }, 1500)
      return
    }

    setIsLoading(false)
  }

  return (
    <main className="min-h-screen flex items-center justify-center py-12 px-4">
      {/* Background Effects */}
      <div className="absolute inset-0 bg-gradient-main" />
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-glow opacity-20 blur-3xl" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 bg-gradient-glow opacity-15 blur-3xl" />

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4 }}
        className="relative z-10 w-full max-w-md"
      >
        <div className="card p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex items-center gap-2 mb-2">
              <Image src="/logo.png" alt="OIOption" width={48} height={48} priority />
            </Link>
            <h1 className="text-2xl font-bold text-gradient">OIOption</h1>
            <p className="text-text-secondary mt-2">{t('login.title')}</p>
          </div>

          {/* Success Message */}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-call/10 border border-call/30 rounded-lg flex items-center gap-3"
            >
              <CheckCircle size={20} className="text-call flex-shrink-0" />
              <span className="text-call text-sm">{t('login.successMessage')}</span>
            </motion.div>
          )}

          {/* Error Message */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-6 p-4 bg-error/10 border border-error/30 rounded-lg flex items-center gap-3"
            >
              <AlertCircle size={20} className="text-error flex-shrink-0" />
              <span className="text-error text-sm">{error}</span>
            </motion.div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email Field */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                {t('login.emailLabel')}
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full pl-12 pr-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-2">
                {t('login.passwordLabel')}
              </label>
              <div className="relative">
                <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-12 pr-12 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-primary py-3 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t('login.submitting')}
                </>
              ) : (
                <>
                  {t('login.submit')}
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="my-6 flex items-center gap-4">
            <div className="flex-1 h-px bg-border-primary" />
            <span className="text-text-muted text-sm">{t('login.or')}</span>
            <div className="flex-1 h-px bg-border-primary" />
          </div>

          {/* Links */}
          <div className="space-y-4 text-center">
            <div className="flex items-center justify-center gap-4 text-sm">
              <Link href="/forgot-password" className="text-text-secondary hover:text-primary-light transition-colors">
                {t('login.forgotPassword')}
              </Link>
              <span className="text-border-primary">|</span>
              <Link href="/contact" className="text-text-secondary hover:text-primary-light transition-colors">
                {t('login.contactSupport')}
              </Link>
            </div>

            <div className="pt-4 border-t border-border-secondary">
              <p className="text-text-secondary text-sm mb-3">{t('login.noAccount')}</p>
              <Link
                href="/register"
                className="btn-secondary w-full py-3 flex items-center justify-center gap-2"
              >
                {t('login.goToPurchase')}
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link href="/" className="text-text-muted text-sm hover:text-primary-light transition-colors">
            {t('login.backToHome')}
          </Link>
        </div>
      </motion.div>
    </main>
  )
}
