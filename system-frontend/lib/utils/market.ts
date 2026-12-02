export function canonicalUnderlying(raw: string | null | undefined): string {
  const value = String(raw || '').trim().toUpperCase()
  if (!value) return ''

  let token = value.split(/[-_/:]/)[0] || value
  for (const suffix of ['USDT', 'USDC', 'USD', 'PERP', 'SWAP']) {
    if (token.length > suffix.length && token.endsWith(suffix)) {
      token = token.slice(0, -suffix.length)
      break
    }
  }

  return token || value
}

export function canonicalExchangeKey(raw: string | null | undefined): string {
  const value = String(raw || '').trim().toLowerCase()
  if (!value) return ''
  if (value.includes('okx') || value.includes('okex')) return 'okx'
  if (value.includes('deribit')) return 'deribit'
  if (value.includes('binance')) return 'binance'
  return value
}

export function exchangeDisplayName(raw: string | null | undefined): string {
  const key = canonicalExchangeKey(raw)
  if (key === 'okx') return 'OKX'
  if (key === 'deribit') return 'Deribit'
  if (key === 'binance') return 'Binance'
  return key.toUpperCase()
}
