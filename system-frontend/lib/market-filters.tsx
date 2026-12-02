'use client'

import { createContext, useContext, useEffect, useMemo, useState } from 'react'

export type MarketScope = 'crypto' | 'us_equity'
export type MarketTimeRange = '15m' | '1h' | '4h' | '24h' | '7d' | '30d'

export interface MarketFilterState {
  market: MarketScope
  underlying: string
  expiry: string
  timeRange: MarketTimeRange
  lastUnderlyingByMarket: Record<MarketScope, string>
}

interface MarketFilterContextValue extends MarketFilterState {
  hydrated: boolean
  setMarket: (market: MarketScope) => void
  setUnderlying: (underlying: string) => void
  setExpiry: (expiry: string) => void
  setTimeRange: (timeRange: MarketTimeRange) => void
}

const STORAGE_KEY = 'oioption.market-filters.v1'
const DEFAULT_STATE: MarketFilterState = {
  market: 'crypto',
  underlying: 'BTC',
  expiry: 'all',
  timeRange: '24h',
  lastUnderlyingByMarket: {
    crypto: 'BTC',
    us_equity: '',
  },
}

const MarketFilterContext = createContext<MarketFilterContextValue | null>(null)

export function MarketFilterProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MarketFilterState>(DEFAULT_STATE)
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored) as Partial<MarketFilterState>
        if (
          (parsed.market === 'crypto' || parsed.market === 'us_equity')
          && typeof parsed.underlying === 'string'
          && ['15m', '1h', '4h', '24h', '7d', '30d'].includes(parsed.timeRange || '')
        ) {
          const lastUnderlyingByMarket = parsed.lastUnderlyingByMarket
            && typeof parsed.lastUnderlyingByMarket === 'object'
            ? {
                crypto: typeof parsed.lastUnderlyingByMarket.crypto === 'string'
                  ? parsed.lastUnderlyingByMarket.crypto
                  : parsed.market === 'crypto' ? parsed.underlying : DEFAULT_STATE.lastUnderlyingByMarket.crypto,
                us_equity: typeof parsed.lastUnderlyingByMarket.us_equity === 'string'
                  ? parsed.lastUnderlyingByMarket.us_equity
                  : parsed.market === 'us_equity' ? parsed.underlying : DEFAULT_STATE.lastUnderlyingByMarket.us_equity,
              }
            : {
                ...DEFAULT_STATE.lastUnderlyingByMarket,
                [parsed.market]: parsed.underlying,
              }
          setState({
            market: parsed.market,
            underlying: parsed.underlying,
            expiry: typeof parsed.expiry === 'string' && parsed.expiry.length > 0 ? parsed.expiry : 'all',
            timeRange: parsed.timeRange as MarketTimeRange,
            lastUnderlyingByMarket,
          })
        }
      }
    } catch {
      window.localStorage.removeItem(STORAGE_KEY)
    } finally {
      setHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [hydrated, state])

  const value = useMemo<MarketFilterContextValue>(() => ({
    ...state,
    hydrated,
    setMarket: (market) => setState((current) => ({
      ...current,
      market,
      underlying: current.lastUnderlyingByMarket[market],
    })),
    setUnderlying: (underlying) => setState((current) => ({
      ...current,
      underlying,
      lastUnderlyingByMarket: {
        ...current.lastUnderlyingByMarket,
        [current.market]: underlying,
      },
    })),
    setExpiry: (expiry) => setState((current) => ({ ...current, expiry: expiry || 'all' })),
    setTimeRange: (timeRange) => setState((current) => ({ ...current, timeRange })),
  }), [hydrated, state])

  return <MarketFilterContext.Provider value={value}>{children}</MarketFilterContext.Provider>
}

export function useMarketFilters() {
  const context = useContext(MarketFilterContext)
  if (!context) throw new Error('useMarketFilters must be used inside MarketFilterProvider')
  return context
}
