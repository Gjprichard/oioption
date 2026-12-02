'use client'

import { useEffect, useState } from 'react'
import { getPublicKline } from '@/lib/market-api'
import type { KlineResponse } from '@/lib/types/market'

export function usePublicKline(symbol: string, timeframe: string, limit = 120, exchange = 'okx', enabled = true) {
  const [data, setData] = useState<KlineResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    if (!enabled) {
      setIsLoading(false)
      return () => {
        cancelled = true
      }
    }

    async function load(showLoading: boolean) {
      try {
        if (showLoading) {
          setIsLoading(true)
        }
        setError(null)
        const result = await getPublicKline({ symbol, timeframe, limit, exchange })
        if (!cancelled) {
          setData(result)
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to load K-line data')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
          timer = setTimeout(() => load(false), 60_000)
        }
      }
    }

    load(true)
    return () => {
      cancelled = true
      if (timer) {
        clearTimeout(timer)
      }
    }
  }, [enabled, exchange, limit, symbol, timeframe])

  return { data, isLoading, error }
}
