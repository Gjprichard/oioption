'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { MarketScope } from '@/lib/market-filters'
import type { ChipAnalysisResponse, ConfigFileResponse, KlineResponse } from '@/lib/types'

// Chip Analysis
export function useChipAnalysis(
  symbols = 'BTC,ETH',
  exchanges = '',
  hours = 6,
  daysToExpiry = 7,
  enabled: boolean = true,
  market: MarketScope = 'crypto',
) {
  return useQuery({
    queryKey: ['chipAnalysis', market, symbols, exchanges, hours, daysToExpiry],
    enabled: enabled && market === 'crypto',
    queryFn: async () => {
      const exParam = exchanges ? `&exchanges=${encodeURIComponent(exchanges)}` : ''
      const { data, error } = await apiRequest<ChipAnalysisResponse>(
        `/data/chip-analysis/analyze?symbols=${symbols}${exParam}&hours=${hours}&days_to_expiry=${daysToExpiry}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 300 * 1000,
    refetchInterval: 300 * 1000,
    refetchOnWindowFocus: false, // Prevent lag from refetch on tab switch
  })
}

// K-line OHLCV
export function useKlineData(symbol = 'BTC', timeframe = '1h', limit = 100, exchange = 'okx', market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['kline', market, symbol, timeframe, limit, exchange],
    enabled: market === 'crypto',
    queryFn: async () => {
      const { data, error } = await apiRequest<KlineResponse>(
        `/data/kline/ohlcv?symbol=${symbol}&timeframe=${timeframe}&limit=${limit}&exchange=${exchange}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  })
}

// Five-Element Strategy Config
export function useStrategiesConfig() {
  return useQuery({
    queryKey: ['strategiesConfig'],
    queryFn: async () => {
      const { data, error } = await apiRequest<ConfigFileResponse>('/config/strategies')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 600 * 1000,
  })
}

// Signal Config
export function useSignalConfig() {
  return useQuery({
    queryKey: ['signalConfig'],
    queryFn: async () => {
      const { data, error } = await apiRequest<ConfigFileResponse>('/config/signals')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 300 * 1000,
  })
}

export function useUpdateSignalConfig() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (config: Record<string, unknown>) => {
      const { data, error } = await apiRequest<ConfigFileResponse>('/config/signals', {
        method: 'POST',
        body: JSON.stringify(config),
        headers: { 'Content-Type': 'application/json' },
      })
      if (error) throw new Error(error)
      return data!
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['signalConfig'] })
    },
  })
}
