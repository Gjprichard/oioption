'use client'

import { AlertTriangle, Loader2, Database } from 'lucide-react'

interface LoadingStateProps {
  message?: string
}

export function LoadingState({ message = 'Loading data...' }: LoadingStateProps) {
  return (
    <div className="professional-card p-8 text-center">
      <Loader2 size={32} className="mx-auto mb-3 text-accent animate-spin" />
      <p className="text-text-muted text-sm">{message}</p>
    </div>
  )
}

interface EmptyStateProps {
  title?: string
  message?: string
  icon?: React.ReactNode
}

export function EmptyState({
  title = 'No data available',
  message = 'There is no data to display right now. Please try again later or check the data source configuration.',
  icon,
}: EmptyStateProps) {
  return (
    <div className="professional-card p-8 text-center">
      {icon || <Database size={40} className="mx-auto mb-3 text-text-muted opacity-50" />}
      <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
      <p className="text-text-muted text-sm max-w-md mx-auto">{message}</p>
    </div>
  )
}

interface DataWrapperProps {
  isLoading: boolean
  isEmpty: boolean
  loadingMessage?: string
  emptyTitle?: string
  emptyMessage?: string
  children: React.ReactNode
}

/** Wraps a data-driven section with loading and empty states */
export function DataWrapper({
  isLoading,
  isEmpty,
  loadingMessage,
  emptyTitle,
  emptyMessage,
  children,
}: DataWrapperProps) {
  if (isLoading) return <LoadingState message={loadingMessage} />
  if (isEmpty) return <EmptyState title={emptyTitle} message={emptyMessage} />
  return <>{children}</>
}
