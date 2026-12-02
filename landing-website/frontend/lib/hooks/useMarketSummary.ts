'use client'

import { useEffect, useState } from 'react'
import { getOptionMarketMeta, getOptionMarketSummary } from '@/lib/market-api'
import type { OptionsMetaResponse, OptionsSummaryResponse } from '@/lib/types/market'

export function useMarketMeta() {
  const [data, setData] = useState<OptionsMetaResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setIsLoading(true)
        setError(null)
        const result = await getOptionMarketMeta()
        if (!cancelled) {
          setData(result)
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to load market meta')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [])

  return { data, isLoading, error }
}

export function useMarketSummary(underlying: string) {
  const [data, setData] = useState<OptionsSummaryResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        setIsLoading(true)
        setError(null)
        const result = await getOptionMarketSummary(underlying)
        if (!cancelled) {
          setData(result)
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.message || 'Failed to load market summary')
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [underlying])

  return { data, isLoading, error }
}
