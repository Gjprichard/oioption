import { useEffect, useRef, useState } from 'react'

export interface MacroStreamUpdate<TEvent extends { id: string }> {
  version: number
  updatedAt: string
  updateType: 'snapshot' | 'full' | 'incremental'
  aggregate: {
    macroTemperature: number
    policySurpriseRisk: number
    inflationPressure: number
    growthStress: number
    energyGeopoliticalRisk: number
    cryptoLiquidityBias: number
  }
  changedEvents: string[]
  newEvents: TEvent[]
  removedEvents: string[]
}

export interface MacroStreamDashboard<TEvent extends { id: string }> {
  asOf: string
  aggregate: MacroStreamUpdate<TEvent>['aggregate']
  events: TEvent[]
}

export function useMacroStream<TEvent extends { id: string }>(
  initialData: MacroStreamDashboard<TEvent> | null,
): {
  data: MacroStreamDashboard<TEvent> | null
  isConnected: boolean
  lastUpdate: Date | null
} {
  const [data, setData] = useState<MacroStreamDashboard<TEvent> | null>(initialData)
  const [isConnected, setIsConnected] = useState(false)
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null)
  const fallbackTimer = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    setData(initialData)
  }, [initialData])

  useEffect(() => {
    let cancelled = false
    const applyUpdate = (update: MacroStreamUpdate<TEvent>) => {
      if (cancelled) return
      setData((previous) => {
        if (!previous) {
          if (update.updateType === 'snapshot' || update.updateType === 'full') {
            return {
              asOf: update.updatedAt,
              aggregate: update.aggregate,
              events: update.newEvents,
            }
          }
          return previous
        }
        const removed = new Set(update.removedEvents)
        const changed = new Set(update.changedEvents)
        const existing = previous.events.filter((event) => !removed.has(event.id) && !changed.has(event.id))
        const events = update.updateType === 'snapshot' || update.updateType === 'full'
          ? update.newEvents
          : [...existing, ...update.newEvents]
        return { ...previous, aggregate: update.aggregate, events, asOf: update.updatedAt }
      })
      setLastUpdate(new Date(update.updatedAt))
    }

    const refreshSnapshot = async () => {
      try {
        const response = await fetch('/trading-api/public/macro/dashboard?limit=12', {
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        })
        if (!response.ok) return
        const payload = await response.json() as MacroStreamDashboard<TEvent>
        if (!cancelled) {
          setData(payload)
          setLastUpdate(new Date(payload.asOf))
        }
      } catch {
        // Keep the last good snapshot while the scheduled cache recovers.
      }
    }

    if (typeof EventSource === 'undefined') {
      fallbackTimer.current = setInterval(refreshSnapshot, 30_000)
      return () => {
        cancelled = true
        if (fallbackTimer.current) clearInterval(fallbackTimer.current)
      }
    }

    const source = new EventSource('/trading-api/public/macro/dashboard/stream')
    const handlePayload = (event: Event) => {
      try {
        applyUpdate(JSON.parse((event as MessageEvent).data) as MacroStreamUpdate<TEvent>)
      } catch {
        // Ignore malformed stream frames and let the next snapshot resync.
      }
    }
    source.addEventListener('snapshot', handlePayload)
    source.addEventListener('full', handlePayload)
    source.addEventListener('incremental', handlePayload)
    source.addEventListener('resync', refreshSnapshot)
    source.onopen = () => setIsConnected(true)
    source.onerror = () => {
      setIsConnected(false)
      if (!fallbackTimer.current) fallbackTimer.current = setInterval(refreshSnapshot, 30_000)
    }

    return () => {
      cancelled = true
      source.close()
      setIsConnected(false)
      if (fallbackTimer.current) {
        clearInterval(fallbackTimer.current)
        fallbackTimer.current = null
      }
    }
  }, [])

  return { data, isConnected, lastUpdate }
}
