'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { MarketScope } from '@/lib/market-filters'

// Backend snapshots are generated every 15 minutes, so tighter polling only
// increases load without improving data freshness.
const DOOMSDAY_REFRESH_MS = 15 * 60 * 1000

export interface DoomsdayResult {
  underlying: string
  allowed: boolean
  confidence: number
  direction: string
  reason: string
  s_macro: number
  s_data: number
  s_tech: number
  s_crypto: number
  fts: number | null
  position_multiplier: number | null
  option_mode: string | null
  otm_band_pct: number | null
  hedge_leverage: number | null
  skew_score: number | null
  skew_direction: string | null
  funding_score: number | null
  funding_direction: string | null
  fat_reason: string | null
  error?: string
}

export interface DoomsdayHistoryItem {
  id: number
  signal_time: string
  underlying: string
  allowed: boolean | null
  confidence: number | null
  direction: string | null
  reason: string | null
  s_macro: number | null
  s_data: number | null
  s_tech: number | null
  s_crypto: number | null
  fts: number | null
  skew_score: number | null
  skew_direction: string | null
  funding_score: number | null
  funding_direction: string | null
  option_mode: string | null
  fat_reason: string | null
}

export function useDoomsdaySignals(underlyings: string = 'BTC,ETH', enabled = true, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['doomsday', market, underlyings],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ data: DoomsdayResult[]; count: number }>(
        `/data/signals/doomsday/evaluate?underlyings=${underlyings}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: DOOMSDAY_REFRESH_MS,
    refetchInterval: DOOMSDAY_REFRESH_MS,
    refetchOnWindowFocus: false,
    enabled: enabled && market === 'crypto',
  })
}

export function useDoomsdayHistory(underlying: string = 'BTC', limit: number = 50, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['doomsday-history', market, underlying, limit],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ data: DoomsdayHistoryItem[]; count: number }>(
        `/data/signals/doomsday/history?underlying=${underlying}&limit=${limit}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: DOOMSDAY_REFRESH_MS,
    refetchInterval: DOOMSDAY_REFRESH_MS,
    refetchOnWindowFocus: false,
    enabled: market === 'crypto',
  })
}
