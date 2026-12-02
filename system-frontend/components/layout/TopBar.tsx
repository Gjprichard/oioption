'use client'

import { useAuth } from '@/lib/auth'
import { LOCALE_TAGS, useTranslation } from '@/lib/i18n'
import { RefreshCw, Calendar, AlertTriangle } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

interface TopBarProps {
  title: string
  subtitle?: string
}

export default function TopBar({ title, subtitle }: TopBarProps) {
  const { user } = useAuth()
  const { t, locale } = useTranslation()
  const queryClient = useQueryClient()
  const [refreshing, setRefreshing] = useState(false)

  const handleRefresh = async () => {
    setRefreshing(true)
    await queryClient.invalidateQueries()
    setTimeout(() => setRefreshing(false), 1000)
  }

  // 计算账户到期信息
  const getExpiryInfo = () => {
    if (!user?.expiry_date) return null

    const daysToExpiry = user.days_to_expiry ?? 0
    const isExpiringSoon = daysToExpiry < 7
    const isExpired = daysToExpiry <= 0

    return {
      expiryDate: user.expiry_date,
      daysToExpiry,
      isExpiringSoon,
      isExpired,
    }
  }

  const expiryInfo = getExpiryInfo()

  return (
    <header className="flex min-w-0 items-center justify-between gap-3 border-b border-[rgba(255,193,7,0.2)] bg-gradient-header px-3 py-3 backdrop-blur-sm lg:sticky lg:top-0 lg:z-40 lg:px-6 lg:py-4">
      <div className="min-w-0">
        <h1 className="text-xl font-bold text-white">{title}</h1>
        {subtitle && (
          <p className="mt-0.5 truncate text-xs text-text-secondary">{subtitle}</p>
        )}
      </div>
      <div className="flex flex-shrink-0 items-center gap-2 lg:gap-4">
        <button
          onClick={handleRefresh}
          className="p-2 rounded-lg bg-[rgba(46,125,50,0.3)] hover:bg-[rgba(46,125,50,0.5)] transition-colors"
          title={t('common.refresh')}
        >
          <RefreshCw
            size={16}
            className={refreshing ? 'animate-spin text-accent' : 'text-text-secondary'}
          />
        </button>

        {/* 账户到期时间显示 */}
        {expiryInfo && (
          <div
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs ${
              expiryInfo.isExpired
                ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                : expiryInfo.isExpiringSoon
                ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30'
                : 'bg-[rgba(46,125,50,0.2)] text-green-400 border border-green-500/30'
            }`}
            title={t('topBar.accountExpiry')}
          >
            {expiryInfo.isExpiringSoon && <AlertTriangle size={14} />}
            {!expiryInfo.isExpiringSoon && <Calendar size={14} />}
            <span className="hidden xl:inline">
              {t('topBar.expiryPrefix')}
              {expiryInfo.expiryDate.split('T')[0]}
              {expiryInfo.isExpired
                ? ` (${t('topBar.expired')})`
                : ` (${t('topBar.remainingDays', { days: expiryInfo.daysToExpiry })})`
              }
            </span>
          </div>
        )}

        <div className="hidden text-xs text-text-muted xl:block">
          {new Date().toLocaleString(LOCALE_TAGS[locale], { timeZone: 'Asia/Singapore' })}
        </div>
      </div>
    </header>
  )
}
