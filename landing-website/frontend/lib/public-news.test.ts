import assert from 'node:assert/strict'
import test from 'node:test'
import { currentBreakingNews } from './public-news.ts'
import type { PublicBreakingNews } from './market-api.ts'

function event(observedAt: string): PublicBreakingNews {
  return {
    eventId: observedAt, observedAt, source: 'official', sourceTier: 'tier1',
    title: 'Test event', category: 'macro_breaking', scenarioKey: 'policy_uncertainty',
    freshnessScore: 80, severity: 75, confirmationState: 'confirmed',
  }
}

test('current breaking news excludes historical, future, and invalid events', () => {
  const now = Date.parse('2026-09-06T12:00:00Z')
  const records = [
    event('2026-09-05T11:59:59Z'), event('invalid'), event('2026-09-06T12:00:01Z'),
    event('2026-09-05T12:00:00Z'), event('2026-09-06T11:00:00Z'),
  ]
  assert.deepEqual(currentBreakingNews(records, now).map((item) => item.observedAt), [
    '2026-09-06T11:00:00Z', '2026-09-05T12:00:00Z',
  ])
  assert.equal(records.length, 5)
  assert.deepEqual(currentBreakingNews(currentBreakingNews(records, now), now + 24 * 60 * 60 * 1000), [])
})
