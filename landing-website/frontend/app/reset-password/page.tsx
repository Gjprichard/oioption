'use client'

import { useState, useEffect, Suspense } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle, AlertCircle, ArrowRight } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

function ResetPasswordForm() {
  const { messages, localeTag } = useI18n()
  const t = messages.resetPassword
  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1'
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      setError(t.errors.invalidToken)
    }
  }, [token, t.errors.invalidToken])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (newPassword.length < 8) {
      setError(t.errors.passwordTooShort)
      return
    }

    if (newPassword !== confirmPassword) {
      setError(t.errors.passwordMismatch)
      return
    }

    if (!token) {
      setError(t.errors.invalidToken)
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch(`${apiBase}/auth/reset-password`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': localeTag,
        },
        body: JSON.stringify({ token, new_password: newPassword }),
      })

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.detail || t.errors.submitError)
      }

      setSuccess(true)
    } catch (err) {
      const message = err instanceof Error ? err.message : t.errors.submitError
      setError(message)
    } finally {
      setIsLoading(false)
    }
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
            <Link href="/" className="inline-flex items-center gap-2 mb-4">
              <Image src="/logo.png" alt="OIOption" width={48} height={48} priority />
            </Link>
            <h1 className="text-2xl font-bold text-gradient">{t.title}</h1>
            <p className="text-text-secondary mt-2">{t.subtitle}</p>
          </div>

          {success ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-6"
            >
              <CheckCircle size={64} className="text-call mx-auto mb-4" />
              <h3 className="text-xl font-bold text-text-primary mb-2">
                {t.successTitle}
              </h3>
              <p className="text-text-secondary text-sm mb-6">
                {t.successDesc}
              </p>
              <Link href="/login" className="btn-primary w-full py-3 flex items-center justify-center gap-2">
                {t.goToLogin}
                <ArrowRight size={18} />
              </Link>
            </motion.div>
          ) : (
            <>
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

              {/* Form */}
              {token && (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* New Password Field */}
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      {t.newPassword}
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t.newPasswordPlaceholder}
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

                  {/* Confirm Password Field */}
                  <div>
                    <label className="block text-sm font-medium text-text-secondary mb-2">
                      {t.confirmPassword}
                    </label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" />
                      <input
                        type={showConfirmPassword ? 'text' : 'password'}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t.confirmPasswordPlaceholder}
                        className="w-full pl-12 pr-12 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary placeholder-text-muted focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
                      >
                        {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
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
                        {t.submitting}
                      </>
                    ) : (
                      <>
                        {t.submit}
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Back to Login */}
          <div className="mt-6 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 text-text-secondary hover:text-primary-light transition-colors text-sm"
            >
              <ArrowLeft size={16} />
              {t.backToLogin}
            </Link>
          </div>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link href="/" className="text-text-muted text-sm hover:text-primary-light transition-colors">
            {t.backToHome}
          </Link>
        </div>
      </motion.div>
    </main>
  )
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </main>
    }>
      <ResetPasswordForm />
    </Suspense>
  )
}
