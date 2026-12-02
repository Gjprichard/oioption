'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { MarketScope } from '@/lib/market-filters'
import type { OptionRecord, OptionStatisticsResponse, TableCounts } from '@/lib/types'

export function useOptionData(days: number = 3, enabled: boolean = true, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['optionData', market, days],
    enabled,
    queryFn: async () => {
      const { data, error } = await apiRequest<{ schema_version?: string; scope?: { market?: string }; observed_at?: string; data: OptionRecord[]; count: number }>(
        `/data/options/recent?days=${days}&market=${market}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 180 * 1000,
    refetchInterval: 180 * 1000,
  })
}

export function useOptionStatistics(
  enabled: boolean = true,
  market: MarketScope = 'crypto',
  underlying?: string,
) {
  const underlyingQuery = underlying?.trim()
    ? `&underlying=${encodeURIComponent(underlying.trim())}`
    : ''
  return useQuery({
    queryKey: ['optionStatistics', market, underlying || '*'],
    enabled: enabled && (market !== 'us_equity' || Boolean(underlying?.trim())),
    queryFn: async () => {
      const { data, error } = await apiRequest<OptionStatisticsResponse>(
        `/data/options/statistics?market=${market}${underlyingQuery}`,
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 180 * 1000,
  })
}

export function useTableCounts(enabled: boolean = true, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['tableCounts', market],
    enabled,
    queryFn: async () => {
      const { data, error } = await apiRequest<TableCounts & { schema_version?: string; scope?: { market?: string }; observed_at?: string }>(`/data/options/table-counts?market=${market}`)
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 300 * 1000,
  })
}
