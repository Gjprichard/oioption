'use client'

import dynamic from 'next/dynamic'
import { memo } from 'react'
import { CHART_LAYOUT, CHART_CONFIG } from './ChartTheme'

// Plotly is large - load it client-side only with loading skeleton
const Plot = dynamic(() => import('react-plotly.js'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-96 bg-gray-50 rounded-lg border border-gray-200">
      <div className="text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-blue-500 border-r-transparent" />
        <p className="mt-3 text-sm text-gray-600">Loading chart...</p>
      </div>
    </div>
  )
})

interface PlotlyChartProps {
  data: any[]
  layout?: Partial<Plotly.Layout>
  config?: Partial<Plotly.Config>
  className?: string
  style?: React.CSSProperties
}

/** Deep merge two objects (1-level deep for Plotly axis objects) */
function mergeAxis(base: any, override: any) {
  if (!override) return base || {}
  if (!base) return override
  return { ...base, ...override }
}

/** Auto-detect if data contains datetime x values and apply time formatting */
function detectTimeAxis(data: any[]): boolean {
  for (const trace of data) {
    const xVals = trace.x
    if (!xVals || !Array.isArray(xVals) || xVals.length === 0) continue
    const sample = xVals[0]
    if (typeof sample === 'string' && /^\d{4}-\d{2}-\d{2}/.test(sample)) return true
    if (sample instanceof Date) return true
  }
  return false
}

const PlotlyChart = memo(function PlotlyChart({
  data,
  layout = {},
  config = {},
  className,
  style,
}: PlotlyChartProps) {
  const isTimeAxis = detectTimeAxis(data)

  const baseXaxis: any = { ...CHART_LAYOUT.xaxis }
  // Auto-apply time axis formatting if datetime detected
  if (isTimeAxis && !(layout.xaxis as any)?.tickformat) {
    baseXaxis.tickformat = '%m-%d %H:%M'
    baseXaxis.hoverformat = '%Y-%m-%d %H:%M:%S'
    baseXaxis.tickangle = -30
  }

  const mergedLayout: any = {
    ...CHART_LAYOUT,
    ...layout,
    // Deep merge all axis variants
    xaxis: mergeAxis(baseXaxis, layout.xaxis),
    yaxis: mergeAxis(CHART_LAYOUT.yaxis, layout.yaxis),
  }

  // Preserve yaxis2, yaxis3 etc. from layout override
  if ((layout as any).yaxis2) mergedLayout.yaxis2 = (layout as any).yaxis2
  if ((layout as any).yaxis3) mergedLayout.yaxis3 = (layout as any).yaxis3
  if ((layout as any).xaxis2) mergedLayout.xaxis2 = (layout as any).xaxis2

  // Preserve layout properties that must not be shallow-overridden
  const preserveKeys = [
    'polar', 'scene', 'shapes', 'annotations', 'barmode', 'bargap',
    'grid', 'ternary', 'geo', 'mapbox', 'coloraxis',
  ] as const
  for (const k of preserveKeys) {
    if ((layout as any)[k] !== undefined) mergedLayout[k] = (layout as any)[k]
  }

  // Deep merge font if specified
  if (layout.font) {
    mergedLayout.font = { ...CHART_LAYOUT.font, ...layout.font }
  }

  // Deep merge hoverlabel
  if (layout.hoverlabel) {
    mergedLayout.hoverlabel = { ...CHART_LAYOUT.hoverlabel, ...layout.hoverlabel }
  }

  // Deep merge margin
  if (layout.margin) {
    mergedLayout.margin = { ...CHART_LAYOUT.margin, ...layout.margin }
  }

  const mergedConfig = { ...CHART_CONFIG, ...config }

  return (
    <div className={className} style={style}>
      <Plot
        data={data}
        layout={mergedLayout}
        config={mergedConfig as any}
        useResizeHandler
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  )
})

export default PlotlyChart
