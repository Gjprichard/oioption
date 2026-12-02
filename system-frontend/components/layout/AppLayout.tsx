'use client'

import { useAuth } from '@/lib/auth'
import { useTranslation } from '@/lib/i18n'
import Sidebar from './Sidebar'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, X } from 'lucide-react'
import { useEffect, useState } from 'react'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth()
  const { t } = useTranslation()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false)

  useEffect(() => {
    if (!loading && !user && pathname !== '/login') {
      router.push('/login')
    }
  }, [loading, user, pathname, router])

  useEffect(() => {
    setMobileNavigationOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!mobileNavigationOpen) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileNavigationOpen])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-accent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-secondary text-sm">{t('common.loading')}</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <div className="min-h-screen lg:flex">
      <Sidebar />
      <div className="sticky top-0 z-50 flex h-12 items-center justify-between border-b border-border-primary bg-bg-primary/95 px-3 backdrop-blur lg:hidden">
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={mobileNavigationOpen}
          onClick={() => setMobileNavigationOpen(true)}
          className="grid h-9 w-9 place-items-center border border-border-primary bg-bg-secondary text-text-primary"
        >
          <Menu size={19} />
        </button>
        <span className="text-sm font-bold text-text-primary">OIOption</span>
        <span className="h-9 w-9" aria-hidden="true" />
      </div>
      {mobileNavigationOpen && (
        <div className="lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavigationOpen(false)}
            className="fixed inset-0 z-[55] cursor-default bg-black/70"
          />
          <Sidebar mobile onNavigate={() => setMobileNavigationOpen(false)} />
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavigationOpen(false)}
            className="fixed left-[13rem] top-3 z-[70] grid h-9 w-9 place-items-center border border-border-primary bg-bg-primary text-text-primary"
          >
            <X size={19} />
          </button>
        </div>
      )}
      <main className="min-h-screen min-w-0 flex-1 overflow-x-hidden lg:ml-64">
        {children}
      </main>
    </div>
  )
}
