'use client'

import { useEffect, useState } from 'react'
import { getOptionMarketSnapshot } from '@/lib/market-api'
import type { OptionsSnapshotResponse } from '@/lib/types/market'

const SNAPSHOT_RETRY_DELAYS_MS = [2_000, 8_000, 16_000]
const SNAPSHOT_REFRESH_INTERVAL_MS = 60_000

interface SnapshotParams {
  underlying: string
  type: string
  expiry: string
  sortBy: string
  hideStale: boolean
  limit: number
}

export function useAggregatedOptionSnapshot(params: SnapshotParams) {
  const [data, setData] = useState<OptionsSnapshotResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let inFlight = false

    async function load() {
      if (cancelled || inFlight) return
      inFlight = true
      setIsLoading(true)
      setError(null)
      let lastError: unknown = null
      try {
        for (let attempt = 0; attempt <= SNAPSHOT_RETRY_DELAYS_MS.length; attempt += 1) {
          try {
            const result = await getOptionMarketSnapshot(params)
            if (!cancelled) setData(result)
            return
          } catch (err) {
            lastError = err
            const delay = SNAPSHOT_RETRY_DELAYS_MS[attempt]
            if (delay == null) break
            await new Promise((resolve) => setTimeout(resolve, delay))
          }
        }
        throw lastError instanceof Error ? lastError : new Error('Failed to load snapshot')
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to load snapshot')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
        inFlight = false
      }
    }

    void load()
    const refreshTimer = window.setInterval(() => { void load() }, SNAPSHOT_REFRESH_INTERVAL_MS)
    return () => {
      cancelled = true
      window.clearInterval(refreshTimer)
    }
  }, [params.expiry, params.hideStale, params.limit, params.sortBy, params.type, params.underlying])

  return { data, isLoading, error, setData }
}
