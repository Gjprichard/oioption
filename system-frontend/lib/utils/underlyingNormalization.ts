export function normalizeUnderlyingDisplay(raw?: string | null): string {
  const value = String(raw || '').trim().toUpperCase()
  if (!value) return ''

  const head = value.split(/[-_/:]/)[0] || value

  for (const suffix of ['USDT', 'USDC', 'USD', 'PERP', 'SWAP']) {
    if (head.length > suffix.length && head.endsWith(suffix)) {
      return head.slice(0, -suffix.length)
    }
  }

  return head
}

export function normalizeUnderlyingList(values?: Array<string | null | undefined>): string[] {
  if (!values || values.length === 0) return []
  return Array.from(
    new Set(
      values
        .map((value) => normalizeUnderlyingDisplay(value))
        .filter(Boolean),
    ),
  ).sort()
}
