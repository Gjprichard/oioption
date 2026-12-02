'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { AuthProvider } from '@/lib/auth'
import { LanguageProvider } from '@/lib/i18n'
import { MarketFilterProvider } from '@/lib/market-filters'

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,              // 30秒数据视为新鲜
            gcTime: 5 * 60_000,             // 缓存5分钟
            refetchOnWindowFocus: false,    // 保持：禁用窗口聚焦刷新
            refetchOnMount: true,           // ✅ 修复 P1-3：启用组件挂载时刷新过期数据
            refetchOnReconnect: true,       // ✅ 修复 P1-3：启用重连时刷新
            retry: 1,                       // 保持：失败重试1次
            retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 3000), // 指数退避
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <MarketFilterProvider>
            {children}
          </MarketFilterProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  )
}
