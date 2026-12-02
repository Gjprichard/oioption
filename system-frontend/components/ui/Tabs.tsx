'use client'

import { useState } from 'react'
import clsx from 'clsx'

interface Tab {
  key: string
  label: string
}

interface TabsProps {
  tabs: Tab[]
  defaultTab?: string
  onChange?: (key: string) => void
  children: (activeTab: string) => React.ReactNode
  className?: string
}

export default function Tabs({
  tabs,
  defaultTab,
  onChange,
  children,
  className,
}: TabsProps) {
  const [active, setActive] = useState(defaultTab || tabs[0]?.key || '')

  const handleClick = (key: string) => {
    setActive(key)
    onChange?.(key)
  }

  return (
    <div className={className}>
      <div className="tab-list mb-4">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => handleClick(tab.key)}
            className={clsx('tab-item', active === tab.key && 'active')}
          >
            {tab.label}
          </button>
        ))}
      </div>
      <div>{children(active)}</div>
    </div>
  )
}
