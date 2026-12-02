'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { SignalHistoryPoint, SignalRecord } from '@/lib/types'
import type { MarketScope } from '@/lib/market-filters'

export function useRecentSignals(limit: number = 50, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['signals', market, limit],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ schema_version?: string; scope?: { market?: string }; observed_at?: string; status?: string; data: SignalRecord[]; count: number; error?: { message?: string } }>(
        `/data/signals/recent?limit=${limit}&market=${market}`
      )
      if (error) throw new Error(error)
      if (data?.status === 'degraded') {
        throw new Error(data.error?.message || 'PostgreSQL signal history is temporarily unavailable')
      }
      return data!
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    retry: false,
    enabled: true,
  })
}

export function useSignalHistory(days: number = 7, bucket: 'day' | 'hour' = 'day', market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['signal-history', market, days, bucket],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ schema_version?: string; scope?: { market?: string; bucket?: string; days?: number }; observed_at?: string; status?: string; data: SignalHistoryPoint[]; count: number; bucket: string; days: number; error?: { message?: string } }>(
        `/data/signals/history?days=${days}&bucket=${bucket}&market=${market}`
      )
      if (error) throw new Error(error)
      if (data?.status === 'degraded') {
        throw new Error(data.error?.message || 'PostgreSQL signal history is temporarily unavailable')
      }
      return data!
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    enabled: true,
  })
}
