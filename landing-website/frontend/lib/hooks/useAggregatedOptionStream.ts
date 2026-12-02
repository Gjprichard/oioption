'use client'

import { startTransition, useEffect, useState } from 'react'
import { getOptionMarketStreamUrl } from '@/lib/market-api'
import type { OptionsSnapshotResponse, StreamHeartbeat, StreamState } from '@/lib/types/market'

interface StreamParams {
  underlying: string
  type: string
  expiry: string
  sortBy: string
  hideStale: boolean
  limit: number
}

export function useAggregatedOptionStream(
  params: StreamParams,
  onSnapshot?: (snapshot: OptionsSnapshotResponse) => void
) {
  const [state, setState] = useState<StreamState>({ status: 'idle' })

  useEffect(() => {
    const url = getOptionMarketStreamUrl(params)
    let eventSource: EventSource | null = null
    let reconnectTimer: number | null = null
    let stopped = false

    const connect = () => {
      if (stopped) return
      eventSource = new EventSource(url)
      setState((prev) => ({ ...prev, status: prev.status === 'idle' ? 'idle' : 'reconnecting' }))

      eventSource.addEventListener('open', () => {
        setState((prev) => ({ ...prev, status: 'live' }))
      })

      eventSource.addEventListener('snapshot', (event) => {
        try {
          const payload = JSON.parse((event as MessageEvent).data) as OptionsSnapshotResponse
          startTransition(() => {
            onSnapshot?.(payload)
            setState((prev) => ({ ...prev, status: 'live' }))
          })
        } catch {
          setState((prev) => ({ ...prev, status: 'degraded' }))
        }
      })

      eventSource.addEventListener('patch', (event) => {
        try {
          const payload = JSON.parse((event as MessageEvent).data) as OptionsSnapshotResponse
          startTransition(() => {
            onSnapshot?.(payload)
            setState((prev) => ({ ...prev, status: 'live' }))
          })
        } catch {
          setState((prev) => ({ ...prev, status: 'degraded' }))
        }
      })

      eventSource.addEventListener('heartbeat', (event) => {
        try {
          const payload = JSON.parse((event as MessageEvent).data) as StreamHeartbeat
          setState({ status: 'live', lastHeartbeatAt: payload.at })
        } catch {
          setState((prev) => ({ ...prev, status: 'degraded' }))
        }
      })

      eventSource.onerror = () => {
        setState((prev) => ({ ...prev, status: 'reconnecting' }))
        eventSource?.close()
        if (!stopped) {
          reconnectTimer = window.setTimeout(connect, 3000)
        }
      }
    }

    connect()

    return () => {
      stopped = true
      if (reconnectTimer) {
        window.clearTimeout(reconnectTimer)
      }
      eventSource?.close()
    }
  }, [onSnapshot, params.expiry, params.hideStale, params.limit, params.sortBy, params.type, params.underlying])

  return state
}
