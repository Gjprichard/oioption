'use client'

import clsx from 'clsx'

interface MetricCardProps {
  label: string
  value: string | number
  delta?: string
  deltaType?: 'positive' | 'negative' | 'neutral'
  icon?: React.ReactNode
  className?: string
}

export default function MetricCard({
  label,
  value,
  delta,
  deltaType = 'neutral',
  icon,
  className,
}: MetricCardProps) {
  return (
    <div className={clsx('metric-card', className)}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-text-secondary font-medium uppercase tracking-wide">
            {label}
          </p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
          {delta && (
            <p
              className={clsx(
                'text-xs mt-1 font-medium',
                deltaType === 'positive' && 'text-call',
                deltaType === 'negative' && 'text-put',
                deltaType === 'neutral' && 'text-text-muted'
              )}
            >
              {delta}
            </p>
          )}
        </div>
        {icon && (
          <div className="p-2 rounded-lg bg-[rgba(255,193,7,0.1)] text-accent">
            {icon}
          </div>
        )}
      </div>
    </div>
  )
}
