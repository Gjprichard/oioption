'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { VolSurfaceResponse } from '@/lib/types'

export function useVolSurfaceModels(
  underlying: string,
  exchange: string,
  days: number = 7,
  enabled: boolean = true,
) {
  return useQuery({
    queryKey: ['volSurface', underlying, exchange, days],
    enabled,
    queryFn: async () => {
      const { data, error } = await apiRequest<VolSurfaceResponse>(
        `/data/visualization/vol-surface?underlying=${underlying}&exchange=${encodeURIComponent(exchange)}&days=${days}`
      )
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 300 * 1000,
    refetchOnWindowFocus: false,
    retry: 2,
  })
}
