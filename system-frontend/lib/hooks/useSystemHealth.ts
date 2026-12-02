'use client'

import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/lib/api'
import type { SystemHealth, ExchangeStatus, SystemStats, SystemControlPlane } from '@/lib/types'

export function useSystemHealth() {
  return useQuery({
    queryKey: ['systemHealth'],
    queryFn: async () => {
      const { data, error } = await apiRequest<SystemHealth>('/system/health')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 30 * 1000,
    refetchInterval: 30 * 1000,
  })
}

export function useSystemStats() {
  return useQuery({
    queryKey: ['systemStats'],
    queryFn: async () => {
      const { data, error } = await apiRequest<SystemStats>('/system/stats')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 60 * 1000,
  })
}

export function useControlPlaneStatus() {
  return useQuery({
    queryKey: ['systemControlPlane'],
    queryFn: async () => {
      const { data, error } = await apiRequest<SystemControlPlane>('/system/control-plane')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 5 * 1000,
    refetchInterval: 10 * 1000,
  })
}

export function useExchangeStatus() {
  return useQuery({
    queryKey: ['exchangeStatus'],
    queryFn: async () => {
      const { data, error } = await apiRequest<{ data: ExchangeStatus[]; count: number }>('/system/exchange-status')
      if (error) throw new Error(error)
      return data!
    },
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
  })
}
