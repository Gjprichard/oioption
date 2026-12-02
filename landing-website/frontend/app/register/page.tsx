'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CheckCircle, AlertCircle } from 'lucide-react'
import { getRegistrationCaptcha, register, sendRegistrationVerification } from '@/lib/api'
import { useI18n } from '@/lib/i18n'

export default function RegisterPage() {
  const { t } = useI18n()
  const [form, setForm] = useState({ email: '', name: '', password: '', verification_code: '', captcha_answer: '' })
  const [captcha, setCaptcha] = useState<{ captcha_id: string; image_data_url: string } | null>(null)
  const [sendingCode, setSendingCode] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const refreshCaptcha = async () => {
    const result = await getRegistrationCaptcha()
    if (result.data) setCaptcha(result.data)
    else setError(result.error || t('register.errors.captcha'))
  }

  useEffect(() => { void refreshCaptcha() }, [])

  const sendCode = async () => {
    setError('')
    if (!form.email || !form.name) {
      setError(t('register.errors.identity'))
      return
    }
    setSendingCode(true)
    if (!captcha) {
      setError(t('register.errors.captcha'))
      return
    }
    const result = await sendRegistrationVerification({ email: form.email, name: form.name, captcha_id: captcha.captcha_id, captcha_answer: form.captcha_answer })
    setSendingCode(false)
    if (result.error) setError(result.error)
    else {
      setForm((current) => ({ ...current, captcha_answer: '' }))
      void refreshCaptcha()
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSuccess(false)
    if (form.password.length < 8) {
      setError(t('register.errors.password'))
      return
    }
    setLoading(true)
    if (!captcha) {
      setError(t('register.errors.captcha'))
      return
    }
    const result = await register({ ...form, captcha_id: captcha.captcha_id })
    setLoading(false)
    if (result.error) {
      setError(result.error)
      return
    }
    setSuccess(true)
  }

  return (
    <main className="min-h-screen flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-md card p-8">
        <div className="text-center mb-8">
          <Link href="/" className="text-2xl font-bold text-gradient">OIOption</Link>
          <h1 className="text-2xl font-bold text-text-primary mt-4">{t('register.title')}</h1>
          <p className="text-text-secondary mt-2">{t('register.subtitle')}</p>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-lg bg-error/10 border border-error/30 text-error text-sm flex gap-2">
            <AlertCircle size={18} className="flex-shrink-0" />{error}
          </div>
        )}
        {success && (
          <div className="mb-5 p-3 rounded-lg bg-call/10 border border-call/30 text-call text-sm flex gap-2">
            <CheckCircle size={18} className="flex-shrink-0" />
            <span>{t('register.success')} <Link className="underline" href="/login">{t('register.login')}</Link></span>
          </div>
        )}

        <form onSubmit={submit} className="space-y-5">
          <label className="block text-sm text-text-secondary">
            {t('register.name')}
            <input required minLength={2} maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-2 w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary" />
          </label>
          <div className="flex gap-2 items-end">
            <label className="block text-sm text-text-secondary flex-1">
              {t('register.verificationCode')}
              <input required inputMode="numeric" maxLength={6} value={form.verification_code} onChange={(e) => setForm({ ...form, verification_code: e.target.value })} className="mt-2 w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary" />
            </label>
            <button type="button" onClick={sendCode} disabled={sendingCode} className="btn-secondary px-3 py-3 text-sm disabled:opacity-60">{sendingCode ? t('register.sendingCode') : t('register.sendCode')}</button>
          </div>
          {captcha && <div className="flex gap-2 items-end">
            <label className="block text-sm text-text-secondary flex-1">
              {t('register.captcha')}
              <input required maxLength={12} value={form.captcha_answer} onChange={(e) => setForm({ ...form, captcha_answer: e.target.value })} className="mt-2 w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary" />
            </label>
            <button type="button" onClick={() => void refreshCaptcha()} className="rounded-lg border border-border-primary p-1" aria-label={t('register.refreshCaptcha')}><img src={captcha.image_data_url} alt={t('register.captcha')} className="h-12 w-28 object-contain" /></button>
          </div>}
          <label className="block text-sm text-text-secondary">
            {t('register.email')}
            <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-2 w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary" />
          </label>
          <label className="block text-sm text-text-secondary">
            {t('register.password')}
            <input required type="password" minLength={8} maxLength={50} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-2 w-full px-4 py-3 bg-bg-card border border-border-primary rounded-xl text-text-primary" />
          </label>
          <button disabled={loading || success} className="btn-primary w-full py-3 flex items-center justify-center gap-2 disabled:opacity-60">
            {loading ? t('register.submitting') : t('register.submit')} <ArrowRight size={16} />
          </button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-6">
          {t('register.hasAccount')} <Link href="/login" className="text-primary-light hover:underline">{t('register.login')}</Link>
        </p>
      </div>
    </main>
  )
}
