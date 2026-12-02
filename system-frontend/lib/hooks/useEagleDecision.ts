'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { EagleDecisionResponse } from '@/lib/types'
import type { MarketScope } from '@/lib/market-filters'

export function useEagleDecisionFusion(limit: number = 50, market: MarketScope = 'crypto') {
  return useQuery({
    queryKey: ['eagleDecisionFusion', market, limit],
    queryFn: async () => {
      const { data, error } = await apiRequest<EagleDecisionResponse>(
        `/data/eagle-decision/fusion?limit=${limit}&market=${market}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 120 * 1000,
    refetchOnWindowFocus: false,
    retry: false,
    enabled: true,
  })
}
