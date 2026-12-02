export function formatSGTDateTime(
  input: string | Date | null | undefined,
  locale: string = 'en-GB',
  fallback: string = '—',
): string {
  if (!input) return fallback
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return fallback
  return date.toLocaleString(locale, {
    timeZone: 'Asia/Singapore',
    hour12: false,
  })
}

export function formatNowSGT(locale: string = 'en-GB'): string {
  return formatSGTDateTime(new Date(), locale)
}
