'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion } from 'framer-motion'
import Image from 'next/image'
import {
  LayoutDashboard,
  Activity,
  Bell,
  BarChart3,
  Brain,
  LineChart,
  TrendingUp,
  Settings,
  LogOut,
  ChevronDown,
  Globe,
} from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/lib/auth'
import { LOCALE_LABELS, SUPPORTED_LOCALES, useTranslation } from '@/lib/i18n'
import clsx from 'clsx'

interface NavSection {
  key: string
  labelKey: string
  icon: React.ReactNode
  href: string
  children?: { key: string; labelKey: string; href: string }[]
}

const NAV_ITEMS: NavSection[] = [
  {
    key: 'dashboard',
    labelKey: 'nav.dashboard',
    icon: <LayoutDashboard size={20} />,
    href: '/dashboard',
  },
  {
    key: 'monitoring',
    labelKey: 'nav.monitoring',
    icon: <Activity size={20} />,
    href: '/monitoring',
  },
  {
    key: 'signals',
    labelKey: 'nav.signals',
    icon: <Bell size={20} />,
    href: '/signals',
    children: [
      { key: 'workflow', labelKey: 'nav.signalsWorkflow', href: '/signals' },
      { key: 'reflexivity', labelKey: 'nav.signalsReflexivity', href: '/signals/reflexivity' },
      { key: 'monitoring', labelKey: 'nav.signalsMonitoring', href: '/signals/monitoring' },
      { key: 'doomsday', labelKey: 'nav.signalsDoomsday', href: '/signals/doomsday' },
      { key: 'config', labelKey: 'nav.signalsConfig', href: '/signals/config' },
    ],
  },
  {
    key: 'net-position',
    labelKey: 'nav.netPosition',
    icon: <BarChart3 size={20} />,
    href: '/net-position',
    children: [
      { key: 'basic', labelKey: 'nav.netPositionBasic', href: '/net-position/basic' },
      { key: 'reflexivity', labelKey: 'nav.netPositionReflexivity', href: '/net-position/reflexivity' },
      { key: '3d-surface', labelKey: 'nav.netPosition3D', href: '/net-position/3d-surface' },
      { key: 'breakeven', labelKey: 'nav.netPositionBreakeven', href: '/net-position/breakeven' },
      { key: 'gamma-monitor', labelKey: 'nav.netPositionGamma', href: '/net-position/gamma-monitor' },
    ],
  },
  {
    key: 'eagle-decision',
    labelKey: 'nav.eagleDecision',
    icon: <Brain size={20} />,
    href: '/eagle-decision',
    children: [
      { key: 'fusion', labelKey: 'nav.eagleFusion', href: '/eagle-decision/fusion' },
      { key: 'signals', labelKey: 'nav.eagleSignals', href: '/eagle-decision/signals' },
      { key: 'support', labelKey: 'nav.eagleSupport', href: '/eagle-decision/support' },
    ],
  },
  {
    key: 'visualization',
    labelKey: 'nav.visualization',
    icon: <LineChart size={20} />,
    href: '/visualization',
  },
  {
    key: 'macro-analysis',
    labelKey: 'nav.macroAnalysis',
    icon: <Globe size={20} />,
    href: '/macro-analysis',
    children: [
      { key: 'monitoring', labelKey: 'nav.macroDataMonitor', href: '/macro-analysis/monitoring' },
      { key: 'calculation', labelKey: 'nav.macroCalculation', href: '/macro-analysis/calculation' },
      { key: 'trading', labelKey: 'nav.macroTradeAnalysis', href: '/macro-analysis/trading' },
      { key: 'strategy', labelKey: 'nav.macroStrategyAnalysis', href: '/macro-analysis/strategy' },
    ],
  },
  {
    key: 'quant-trading',
    labelKey: 'nav.quantTrading',
    icon: <TrendingUp size={20} />,
    href: '/quant-trading',
    children: [
      { key: 'dashboard', labelKey: 'nav.quantDashboard', href: '/quant-trading' },
      { key: 'macro-blueprint', labelKey: 'nav.quantMacroBlueprint', href: '/quant-trading/macro-blueprint' },
      { key: 'strategic', labelKey: 'nav.quantStrategic', href: '/quant-trading/strategic' },
      { key: 'tactical', labelKey: 'nav.quantTactical', href: '/quant-trading/tactical' },
      { key: 'strategy-matrix', labelKey: 'nav.quantStrategyMatrix', href: '/quant-trading/strategy-matrix' },
      { key: 'execution', labelKey: 'nav.quantExecution', href: '/quant-trading/execution' },
    ],
  },
  {
    key: 'configuration',
    labelKey: 'nav.configuration',
    icon: <Settings size={20} />,
    href: '/configuration',
    children: [
      { key: 'account-permissions', labelKey: 'nav.configAccountPermissions', href: '/configuration/account-permissions' },
      { key: 'comment-moderation', labelKey: 'nav.configCommentModeration', href: '/configuration/comment-moderation' },
      { key: 'research-upload', labelKey: 'nav.configResearchUpload', href: '/configuration/research-upload' },
      { key: 'outreach-campaigns', labelKey: 'nav.configOutreachCampaigns', href: '/configuration/outreach-campaigns' },
      { key: 'system-status', labelKey: 'nav.configSystemStatus', href: '/configuration/system-status' },
      { key: 'control-center', labelKey: 'nav.quantControlCenter', href: '/quant-trading/control-center' },
      { key: 'api-config', labelKey: 'nav.configAPI', href: '/configuration/api-config' },
      { key: 'cache', labelKey: 'nav.configCache', href: '/configuration/cache' },
      { key: 'export', labelKey: 'nav.configExport', href: '/configuration/export' },
    ],
  },
]

const NAV_FEATURE_MAP: Record<string, string> = {
  dashboard: 'dashboard',
  monitoring: 'monitoring',
  visualization: 'visualization',
  'macro-analysis': 'macro_analysis',
}

const NAV_CHILD_FEATURE_MAP: Record<string, Record<string, string>> = {
  signals: {
    workflow: 'signals',
    reflexivity: 'signals',
    monitoring: 'signals',
    doomsday: 'signals',
    config: 'signal-config',
  },
  'net-position': {
    basic: 'net_position_basic',
    reflexivity: 'net_position_basic',
    '3d-surface': 'net_position_advanced',
    breakeven: 'net_position_advanced',
    'gamma-monitor': 'gamma_monitor',
  },
  'macro-analysis': {
    monitoring: 'macro_analysis',
    calculation: 'macro_analysis',
    trading: 'macro_analysis',
    strategy: 'macro_blueprint',
  },
  'eagle-decision': {
    fusion: 'eagle_decision',
    signals: 'eagle_decision',
    support: 'eagle_decision',
  },
  'quant-trading': {
    dashboard: 'quant_trading_basic',
    'macro-blueprint': 'macro_blueprint',
    strategic: 'quant_trading_basic',
    tactical: 'quant_trading_basic',
    execution: 'quant_trading_basic',
    'strategy-matrix': 'strategy-matrix',
  },
  configuration: {
    'account-permissions': 'account-permissions',
    'comment-moderation': 'comment-moderation',
    'research-upload': 'research-upload',
    'outreach-campaigns': 'outreach-campaigns',
    'system-status': 'system-status',
    'control-center': 'control-center',
    'api-config': 'api-config',
    cache: 'cache-management',
    export: 'data-export',
  },
}

interface SidebarProps {
  mobile?: boolean
  onNavigate?: () => void
}

export default function Sidebar({ mobile = false, onNavigate }: SidebarProps) {
  const pathname = usePathname()
  const { user, logout, canAccess } = useAuth()
  const { t, locale, setLocale } = useTranslation()
  const [expanded, setExpanded] = useState<string | null>(null)

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  const handleNav = (item: NavSection) => {
    if (item.children) {
      setExpanded(expanded === item.key ? null : item.key)
    }
  }

  return (
    <aside
      aria-label="Primary navigation"
      className={clsx(
        'fixed bottom-0 left-0 top-0 z-[60] w-64 flex-col overflow-hidden border-r-[3px] border-[rgba(255,193,7,0.3)] bg-gradient-sidebar',
        mobile ? 'flex lg:hidden' : 'hidden lg:flex',
      )}
    >
      {/* Header */}
      <div className="p-5 text-center border-b border-[rgba(255,193,7,0.2)]">
        <div className="bg-gradient-header rounded-xl p-4 shadow-glow flex flex-col items-center gap-2">
          <Image src="/logo.png" alt="OIOption" width={48} height={48} className="rounded-lg" />
          <div>
            <h1 className="text-lg font-bold text-white">OIOption</h1>
            <p className="text-xs text-text-secondary">{t('auth.systemName')}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const parentFeature = NAV_FEATURE_MAP[item.key]
          if (!item.children && parentFeature && !canAccess(parentFeature)) return null

          let visibleChildren = item.children
          if (item.children) {
            const childFeatureMap = NAV_CHILD_FEATURE_MAP[item.key] || {}
            visibleChildren = item.children.filter((child) => {
              const feature = childFeatureMap[child.key]
              return feature ? canAccess(feature) : true
            })
            if (visibleChildren.length === 0) return null
          }

          const active = isActive(item.href)
          const isExpanded = expanded === item.key || (visibleChildren && isActive(item.href))

          return (
            <div key={item.key}>
              {visibleChildren ? (
                <button
                  onClick={() => handleNav(item)}
                  className={clsx(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm transition-all duration-200',
                    active
                      ? 'bg-gradient-nav-active text-white shadow-glow border-primary-light font-semibold'
                      : 'bg-[rgba(15,23,42,0.72)] border-[rgba(75,85,99,0.45)] text-[#f5f5f5] hover:bg-[rgba(30,41,59,0.96)] hover:border-primary/70 hover:shadow-[0_10px_24px_rgba(15,23,42,0.28)]'
                  )}
                >
                  {item.icon}
                  <span className="flex-1">{t(item.labelKey)}</span>
                  <ChevronDown
                    size={16}
                    className={clsx(
                      'transition-transform duration-200',
                      isExpanded && 'rotate-180'
                    )}
                  />
                </button>
              ) : (
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={clsx(
                    'w-full flex items-center gap-3 px-4 py-3 rounded-xl border text-left text-sm transition-all duration-200',
                    active
                      ? 'bg-gradient-nav-active text-white shadow-glow border-primary-light font-semibold'
                      : 'bg-[rgba(15,23,42,0.72)] border-[rgba(75,85,99,0.45)] text-[#f5f5f5] hover:bg-[rgba(30,41,59,0.96)] hover:border-primary/70 hover:shadow-[0_10px_24px_rgba(15,23,42,0.28)]'
                  )}
                >
                  {item.icon}
                  <span className="flex-1">{t(item.labelKey)}</span>
                </Link>
              )}

              {visibleChildren && isExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="ml-6 mt-1 space-y-1"
                >
                  {visibleChildren.map((child) => (
                    <Link
                      key={child.key}
                      href={child.href}
                      onClick={onNavigate}
                      className={clsx(
                        'block w-full rounded-lg border px-3 py-2 text-left text-xs transition-all duration-200',
                        pathname === child.href
                          ? 'border-primary/60 bg-primary/20 text-white font-semibold shadow-[0_8px_18px_rgba(46,125,50,0.18)]'
                          : 'border-transparent bg-[rgba(15,23,42,0.38)] text-text-secondary hover:border-[rgba(75,85,99,0.45)] hover:text-white hover:bg-[rgba(46,125,50,0.08)]'
                      )}
                    >
                      {t(child.labelKey)}
                    </Link>
                  ))}
                </motion.div>
              )}
            </div>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-[rgba(255,193,7,0.2)]">
        <div className="mb-2 rounded-lg border border-[rgba(75,85,99,0.45)] bg-[rgba(15,23,42,0.35)] px-3 py-2">
          <div className="mb-2 flex items-center gap-2 text-sm text-text-secondary">
          <Globe size={16} />
            <span className="flex-1 text-left">Language</span>
          </div>
          <select
            value={locale}
            onChange={(e) => setLocale(e.target.value as typeof locale)}
            className="w-full rounded-md border border-[rgba(75,85,99,0.6)] bg-[rgba(15,23,42,0.85)] px-2.5 py-2 text-sm text-white outline-none transition-colors hover:border-primary focus:border-primary"
          >
            {SUPPORTED_LOCALES.map((code) => (
              <option key={code} value={code}>
                {LOCALE_LABELS[code]}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs text-text-muted mb-3">
          {user?.email || t('auth.notLoggedIn')}
          <br />
          <span className="text-accent text-[10px]">{user?.plan_type?.toUpperCase()} Plan</span>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors"
        >
          <LogOut size={16} />
          {t('auth.logout')}
        </button>
      </div>
    </aside>
  )
}
