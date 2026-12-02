/**
 * Professional Financial Chart Theme
 * Institutional-grade Plotly configuration for crypto options analytics
 */

import { formatSGTDateTime } from '@/lib/utils/dateTime'

// ─── Color Palette ────────────────────────────────────────────────────────────

export const CHART_COLORS = {
  // Directional
  call: '#00cc44',
  put: '#ff073a',
  bullish: '#26a69a',
  bearish: '#ef5350',

  // Positions & structure
  netPosition: '#ffa500',
  currentPrice: '#ffd700',
  maxPain: '#9C27B0',
  support: '#81C784',
  resistance: '#E57373',

  // Brand
  primary: '#2E7D32',
  accent: '#FFC107',
  info: '#2196F3',
  warning: '#FF9800',

  // Neutral
  grid: 'rgba(46, 125, 50, 0.15)',
  gridStrong: 'rgba(46, 125, 50, 0.3)',
  text: '#E8F5E8',
  textMuted: '#9E9E9E',
  textDim: 'rgba(232,245,232,0.4)',

  // Series palette (for multi-series charts)
  series: ['#FFC107', '#2196F3', '#FF9800', '#9C27B0', '#00BCD4', '#E91E63', '#8BC34A', '#795548'],
} as const

// ─── Standard Layout ──────────────────────────────────────────────────────────

export const CHART_LAYOUT: Partial<Plotly.Layout> = {
  paper_bgcolor: 'rgba(10, 10, 10, 0.85)',
  plot_bgcolor: 'rgba(8, 8, 8, 0.9)',
  font: {
    color: '#E8F5E8',
    family: "'Inter', 'SF Pro Display', -apple-system, sans-serif",
    size: 12,
  },
  title: {
    font: { size: 14, color: '#E8F5E8' },
    x: 0.01,
    xanchor: 'left' as const,
  },
  xaxis: {
    gridcolor: 'rgba(46, 125, 50, 0.15)',
    zerolinecolor: 'rgba(46, 125, 50, 0.3)',
    tickfont: { color: 'rgba(232,245,232,0.7)', size: 10 },
    linecolor: 'rgba(46, 125, 50, 0.25)',
    showline: true,
    linewidth: 1,
  },
  yaxis: {
    gridcolor: 'rgba(46, 125, 50, 0.15)',
    zerolinecolor: 'rgba(46, 125, 50, 0.3)',
    tickfont: { color: 'rgba(232,245,232,0.7)', size: 10 },
    linecolor: 'rgba(46, 125, 50, 0.25)',
    showline: true,
    linewidth: 1,
  },
  hoverlabel: {
    bgcolor: 'rgba(15, 15, 15, 0.96)',
    font: { size: 12, family: "'Inter', sans-serif", color: '#E8F5E8' },
    bordercolor: 'rgba(255, 193, 7, 0.4)',
  },
  hovermode: 'x unified' as const,
  legend: {
    bgcolor: 'rgba(0,0,0,0)',
    font: { color: '#E8F5E8', size: 10 },
    orientation: 'h' as const,
    yanchor: 'bottom' as const,
    y: 1.02,
    xanchor: 'center' as const,
    x: 0.5,
  },
  margin: { t: 40, r: 20, b: 40, l: 55 },
}

// ─── Time Axis Defaults ──────────────────────────────────────────────────────

/** Standard time axis configuration for datetime x-axes */
export const TIME_XAXIS_DEFAULTS = {
  tickformat: '%m-%d %H:%M',
  dtick: undefined as number | undefined,
  tickangle: -30,
  hoverformat: '%Y-%m-%d %H:%M:%S',
}

/** Format a timestamp to SGT display string */
export function formatTimeSGT(ts: string | Date): string {
  return formatSGTDateTime(ts)
}

// ─── Config ───────────────────────────────────────────────────────────────────

export const CHART_CONFIG: Partial<Plotly.Config> = {
  displayModeBar: true,
  displaylogo: false,
  modeBarButtonsToRemove: [
    'lasso2d',
    'select2d',
    'autoScale2d',
    'toImage',
    'zoomIn2d',
    'zoomOut2d',
  ],
  responsive: true,
}

// ─── Color Scales ─────────────────────────────────────────────────────────────

/** PCR color scale: green (bullish) → yellow (neutral) → red (bearish) */
export const PCR_COLORSCALE: [number, string][] = [
  [0.0, '#00cc44'],
  [0.4, '#81C784'],
  [0.5, '#ffeb3b'],
  [0.6, '#FF9800'],
  [1.0, '#ff073a'],
]

/** Net Position: red (short) → white (neutral) → green (long) */
export const NET_POSITION_COLORSCALE: [number, string][] = [
  [0.0, '#ff073a'],
  [0.3, '#ff6b6b'],
  [0.5, '#ffffff'],
  [0.7, '#6bcf7f'],
  [1.0, '#00cc44'],
]

/** Activity heatmap: dark → amber → bright */
export const ACTIVITY_COLORSCALE: [number, string][] = [
  [0.0, 'rgba(27,62,27,0.2)'],
  [0.3, 'rgba(46,125,50,0.5)'],
  [0.6, '#FFC107'],
  [1.0, '#ff9800'],
]

/** Anomaly scale: green (normal) → yellow → orange → red (critical) */
export const ANOMALY_COLORSCALE: [number, string][] = [
  [0.0, '#2E7D32'],
  [0.33, '#FFD54F'],
  [0.66, '#FF9800'],
  [1.0, '#ff073a'],
]

// ─── Color Helpers ────────────────────────────────────────────────────────────

/** Convert any CSS color (hex or rgb) to rgba with given alpha */
export function colorWithAlpha(color: string, alpha: number): string {
  // Handle hex colors
  if (color.startsWith('#')) {
    const hex = color.slice(1)
    const r = parseInt(hex.slice(0, 2), 16)
    const g = parseInt(hex.slice(2, 4), 16)
    const b = parseInt(hex.slice(4, 6), 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  // Handle rgb(r,g,b) → rgba(r,g,b,alpha)
  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `,${alpha})`)
  }
  // Handle existing rgba - replace alpha
  if (color.startsWith('rgba(')) {
    return color.replace(/,[^,]*\)$/, `,${alpha})`)
  }
  return color
}

// ─── Layout Helpers ───────────────────────────────────────────────────────────

/** Standard secondary Y-axis config (for dual-axis charts) */
export const YAXIS2_DEFAULTS = {
  overlaying: 'y' as const,
  side: 'right' as const,
  gridcolor: 'rgba(0,0,0,0)',
  tickfont: { color: 'rgba(232,245,232,0.5)', size: 10 },
  showgrid: false,
}

/** Threshold / reference line shape generator */
export function hLine(y: number, color: string, dash: string = 'dash', width: number = 1): Partial<Plotly.Shape> {
  return {
    type: 'line',
    x0: 0, x1: 1, xref: 'paper' as any,
    y0: y, y1: y, yref: 'y' as any,
    line: { color, width, dash: dash as any },
  }
}

/** Vertical reference line */
export function vLine(x: number | string, color: string, dash: string = 'dash', width: number = 1.5): Partial<Plotly.Shape> {
  return {
    type: 'line',
    x0: x, x1: x, xref: 'x' as any,
    y0: 0, y1: 1, yref: 'paper' as any,
    line: { color, width, dash: dash as any },
  }
}

/** Annotation helper */
export function chartAnnotation(
  text: string,
  x: number | string,
  y: number | string,
  opts: Partial<Plotly.Annotations> = {}
): Partial<Plotly.Annotations> {
  return {
    text,
    x, y,
    showarrow: false,
    font: { size: 10, color: '#E8F5E8' },
    bgcolor: 'rgba(18,40,18,0.8)',
    bordercolor: 'rgba(255,193,7,0.3)',
    borderwidth: 1,
    borderpad: 3,
    ...opts,
  }
}

/** Standard dark 3D scene */
export const SCENE_3D = {
  bgcolor: 'rgba(0,0,0,0)',
  xaxis: { gridcolor: 'rgba(46,125,50,0.15)', tickfont: { size: 9, color: '#9E9E9E' } },
  yaxis: { gridcolor: 'rgba(46,125,50,0.15)', tickfont: { size: 9, color: '#9E9E9E' } },
  zaxis: { gridcolor: 'rgba(46,125,50,0.15)', tickfont: { size: 9, color: '#9E9E9E' } },
}
