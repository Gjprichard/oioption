'use client'

import { Lock } from 'lucide-react'

export function PermissionNotice({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="professional-card p-6 flex items-center justify-center min-h-[240px]">
      <div className="text-center space-y-4 max-w-md">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[rgba(255,193,7,0.1)] flex items-center justify-center">
          <Lock size={32} className="text-warning" />
        </div>
        <h2 className="text-xl font-bold text-white">{title}</h2>
        <p className="text-text-muted text-sm">{description}</p>
      </div>
    </div>
  )
}
