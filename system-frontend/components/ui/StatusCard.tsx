'use client'

import clsx from 'clsx'
import { useTranslation } from '@/lib/i18n'

interface StatusCardProps {
  label: string
  status: 'active' | 'inactive' | 'warning' | 'error'
  detail?: string
  className?: string
}

const STATUS_CONFIG = {
  active: { dot: 'bg-success', textKey: 'status.active', textColor: 'text-success' },
  inactive: { dot: 'bg-gray-500', textKey: 'status.inactive', textColor: 'text-gray-400' },
  warning: { dot: 'bg-warning', textKey: 'status.warning', textColor: 'text-warning' },
  error: { dot: 'bg-error', textKey: 'status.error', textColor: 'text-error' },
}

export default function StatusCard({
  label,
  status,
  detail,
  className,
}: StatusCardProps) {
  const { t } = useTranslation()
  const config = STATUS_CONFIG[status]

  return (
    <div className={clsx('professional-card', className)}>
      <div className="flex items-center gap-2 mb-1">
        <span className={clsx('status-dot', config.dot)} />
        <span className="text-xs text-text-secondary">{label}</span>
      </div>
      <p className={clsx('text-sm font-semibold', config.textColor)}>
        {t(config.textKey)}
      </p>
      {detail && (
        <p className="text-xs text-text-muted mt-1 truncate">{detail}</p>
      )}
    </div>
  )
}
