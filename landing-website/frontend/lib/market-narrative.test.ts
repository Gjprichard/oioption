import assert from 'node:assert/strict'
import test from 'node:test'

import { buildMarketNarrativeHotspots, buildMarketNarrativeThemes, buildOptionActivityRadar, mergeActivityRadar } from './market-narrative.ts'
import type { MarketNarrativeCopy, NarrativeMarketState } from './market-narrative.ts'
import type { OptionsSnapshotResponse } from './types/market.ts'

const copy: MarketNarrativeCopy = {
  crossAsset: 'Cross asset',
  cryptoShort: 'Crypto',
  equityShort: 'Equity',
  riskAppetiteTheme: 'Risk appetite expanding',
  riskAppetiteDetail: 'Risk is being added.',
  defensiveTheme: 'Protection rising',
  defensiveDetail: 'Protection is being added.',
  twoWayTheme: 'Two-way repricing',
  twoWayDetail: 'The market is repricing both directions.',
  rotationTheme: 'Rotation',
  rotationDetail: 'Risk is rotating across assets.',
  volatilityTheme: 'Volatility demand',
  volatilityDetail: 'The outcome range is widening.',
  catalystTheme: 'Event risk',
  catalystDetail: 'Events are driving prices.',
  attentionTheme: 'Attention shift',
  attentionDetail: 'Attention is moving.',
  whaleTheme: 'Large-holder pressure',
  whaleDetail: 'Large positions are changing.',
  optionsStructureEvidence: 'Options structure',
  benchmarkEvidence: 'Benchmark trend',
  signalEvidence: 'Signal engine',
  macroEvidence: 'Macro state',
  breakingEvidence: 'News events',
  searchEvidence: 'Search attention',
  whaleEvidence: 'Whale flow',
  optionsActivity: 'Options activity',
  optionSnapshotSource: 'Options cross-section',
  callActivityTitle: 'Call activity',
  putActivityTitle: 'Put activity',
}

function marketState(direction: NarrativeMarketState['direction'], score: number): NarrativeMarketState {
  return {
    score,
    direction,
    asOf: '2026-09-04T00:00:00Z',
    summary: null,
  }
}

test('market narrative selects a dynamic sentiment theme instead of fixed underlyings', () => {
  const themes = buildMarketNarrativeThemes({
    crypto: marketState('callHeavy', 78),
    equity: marketState('riskOn', 66),
    macroScore: 58,
    signals: [],
    breaking: [],
    news: [],
    trends: [],
    whaleFlow: null,
    copy,
  })

  assert.equal(themes[0]?.id, 'risk-appetite')
  assert.equal(themes[0]?.underlying, copy.riskAppetiteTheme)
  assert.equal(themes[0]?.direction, 'bullish')
  assert.doesNotMatch(JSON.stringify(themes), /QQQ|SPY|DIA|top.?3/i)
})

test('market narrative changes when defensive evidence dominates', () => {
  const themes = buildMarketNarrativeThemes({
    crypto: marketState('putHeavy', 82),
    equity: marketState('riskOff', 74),
    macroScore: 76,
    signals: [],
    breaking: [],
    news: [],
    trends: [],
    whaleFlow: null,
    copy,
  })

  assert.equal(themes[0]?.id, 'defensive-demand')
  assert.equal(themes[0]?.direction, 'bearish')
})

function optionSnapshot(): OptionsSnapshotResponse {
  const rows = Array.from({ length: 12 }, (_, index) => ({
    key: `BTC-${index}`,
    underlying: 'BTC',
    expiry: '2026-09-25',
    strike: 100_000 + index * 1_000,
    type: 'C' as const,
    bid: 100,
    ask: 101,
    mark: 100.5,
    last: 100.5,
    iv: 0.5,
    delta: 0.5,
    gamma: 0.01,
    theta: -0.01,
    vega: 0.1,
    openInterest: index === 11 ? 5_000 : 100 + index,
    volume24h: index === 11 ? 10_000 : 10 + index,
    spreadPct: 0.01,
    updatedAt: '2026-09-04T00:00:00Z',
    sourceCount: 2,
    stale: false,
  }))
  return {
    asOf: '2026-09-04T00:00:00Z',
    summary: {
      asOf: '2026-09-04T00:00:00Z',
      underlying: 'BTC',
      aggregationMode: 'test',
      sourcesOnline: 2,
      referenceUnderlyingPrice: 110_000,
      totalContracts: rows.length,
      atmIv: 0.5,
      totalOpenInterest: 6_166,
      totalVolume24h: 10_176,
      staleRows: 0,
      weights: { okx: 0.5, deribit: 0.5, binance: 0 },
    },
    filters: {
      underlying: 'BTC',
      optionType: 'all',
      expiry: 'all',
      sortBy: 'oi',
      hideStale: false,
      limit: 1_000,
    },
    rows,
  }
}

test('activity radar derives rows from the live option cross-section when signals are empty', () => {
  const derived = buildOptionActivityRadar([optionSnapshot()], copy)
  const merged = mergeActivityRadar([], derived)

  assert.ok(merged.length > 0)
  assert.equal(merged[0]?.underlying, 'BTC')
  assert.equal(merged[0]?.source, copy.optionSnapshotSource)
  assert.ok((merged[0]?.heatScore ?? 0) >= 62)
})

test('activity radar does not publish stale option snapshots as live activity', () => {
  const snapshot = optionSnapshot()
  snapshot.rows = snapshot.rows.map((row) => ({ ...row, stale: true, sourceCount: 0 }))

  assert.deepEqual(buildOptionActivityRadar([snapshot], copy), [])
})

test('narrative evidence exposes positioning ratios without inventing intent', () => {
  const snapshot = optionSnapshot()
  snapshot.rows = [
    ...snapshot.rows,
    ...Array.from({ length: 4 }, (_, index) => ({
      ...snapshot.rows[index],
      key: `BTC-P-${index}`,
      type: 'P' as const,
      delta: -0.35,
      openInterest: 500,
      volume24h: 250,
    })),
  ]
  const themes = buildMarketNarrativeThemes({
    crypto: marketState('callHeavy', 78),
    equity: { ...marketState('riskOn', 66), priceChangePct: 1.2, priceChangeSource: 'benchmark test' },
    macroScore: 58,
    signals: [],
    breaking: [],
    news: [],
    trends: [{ term: 'bitcoin ETF', traffic: '20K+', regions: ['US'], rank: 1, observedAt: '2026-09-04T00:00:00Z', url: null }, { term: 'ether options', traffic: '5K+', regions: ['GB'], rank: 2, observedAt: '2026-09-04T00:00:00Z', url: null }],
    whaleFlow: null,
    optionSnapshots: [snapshot],
    searchSource: 'google_trends',
    searchSourceLabel: 'Google Trends',
    copy,
  })

  assert.ok(themes.length > 0)
  assert.equal(themes[0]?.evidence.callOiShare != null, true)
  assert.equal(themes[0]?.evidence.putOiShare != null, true)
  assert.equal(themes[0]?.evidence.directionalExposurePct != null, true)
  assert.equal(themes[0]?.evidence.searchSource, 'Google Trends')
  assert.equal(themes[0]?.evidence.priceChangePct, 1.2)
  assert.ok((themes[0]?.evidence.impliedMove7dPct ?? 0) > 0)
})

test('whale evidence keeps unavailable USD fields null instead of publishing zero', () => {
  const emptyMover = { inflowUsd: null, outflowUsd: null, balanceDeltaUsd: null }
  const asset = {
    available: true,
    rankMomentumScore: 50,
    exchangeInflowPressure: 50,
    custodyMigrationScore: 50,
    confidence: 0.8,
    topMovers: [emptyMover],
  }
  const whale = {
    stale: false,
    btc: asset,
    eth: { ...asset, topMovers: [] },
    methodology: { exchangeInflowIsNotConfirmedSelling: true },
  } as any
  const themes = buildMarketNarrativeThemes({
    crypto: marketState('putHeavy', 72),
    equity: marketState('riskOff', 65),
    macroScore: 64,
    signals: [],
    breaking: [],
    news: [],
    trends: [],
    whaleFlow: whale,
    copy,
  })
  const whaleTheme = themes.find((theme) => theme.id === 'large-holder-pressure')
  assert.equal(whaleTheme?.evidence.whaleInflowUsd, null)
  assert.equal(whaleTheme?.evidence.whaleOutflowUsd, null)
  assert.equal(whaleTheme?.evidence.whaleNetBalanceChangeUsd, null)
})

test('narrative hotspots rotate from the latest 24-hour evidence', () => {
  const hotspots = buildMarketNarrativeHotspots({
    trends: [
      { term: 'AI safety', traffic: '18K+', regions: ['US'], rank: 1, observedAt: '2026-09-04T10:00:00Z', url: null },
      { term: 'rate hikes', traffic: '12K+', regions: ['GB'], rank: 2, observedAt: '2026-09-04T09:00:00Z', url: null },
      { term: 'celebrity tour', traffic: '30K+', regions: ['US'], rank: 1, observedAt: '2026-09-04T09:45:00Z', url: null },
    ],
    news: [
      { source: 'wire', title: 'AI safety standards move into focus', published_at: '2026-09-04T09:30:00Z', fetched_at: null },
      { source: 'wire', title: 'Rate hikes reshape the macro outlook', published_at: '2026-09-04T08:30:00Z', fetched_at: null },
    ],
    breaking: [],
    signals: [],
    copy: { searchEvidence: 'Search', breakingEvidence: 'News', signalEvidence: 'Signals' },
  })

  assert.equal(hotspots.length, 2)
  assert.equal(hotspots[0]?.label, 'AI safety')
  assert.equal(hotspots[1]?.label, 'rate hikes')
  assert.equal(hotspots[0]?.headlineCount, 1)
  assert.equal(hotspots[1]?.headlineCount, 1)
  assert.deepEqual(hotspots[0]?.relatedUnderlyings, ['QQQ'])
  assert.deepEqual(hotspots[1]?.relatedUnderlyings, ['SPY', 'QQQ', 'DIA'])
  assert.equal(hotspots.some((hotspot) => hotspot.label === 'celebrity tour'), false)
})
