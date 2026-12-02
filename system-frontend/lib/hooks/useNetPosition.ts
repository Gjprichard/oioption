'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { MarketScope } from '@/lib/market-filters'
import type { NetPositionRecord } from '@/lib/types'

export function useNetPositionSnapshot(limit: number = 2000, enabled = true, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['netPositionSnapshot', market, limit],
    enabled,
    queryFn: async () => {
      const { data, error } = await apiRequest<{ data: NetPositionRecord[]; count: number }>(
        `/data/net-positions/snapshot?limit=${limit}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 300 * 1000,
    refetchInterval: enabled ? 300 * 1000 : false,
    refetchOnWindowFocus: false, // Prevent lag from refetch on tab switch
  })
}

export function useNetPositionGrid(
  underlying?: string,
  exchange?: string,
  windowMinutes: number = 120,
  market: MarketScope = 'crypto',
) {
  return useQuery({
    queryKey: ['netPositionGrid', market, underlying, exchange, windowMinutes],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (underlying) params.set('underlying', underlying)
      if (exchange) params.set('exchange', exchange)
      params.set('window_minutes', String(windowMinutes))
      const { data, error } = await apiRequest<{ data: NetPositionRecord[]; count: number }>(
        `/data/net-positions/grid?${params}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 120 * 1000,
    enabled: !!underlying,
  })
}
