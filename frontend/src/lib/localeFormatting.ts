export function formatDate(
  value: Date | string | number,
  locale: string,
  options: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, options).format(date)
}

export function formatTime(
  value: Date | string | number,
  locale: string,
  options: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' },
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(locale, options).format(date)
}

export function formatNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value)
}

export function formatRelativeDate(
  value: Date | string | number,
  locale: string,
  now: Date = new Date(),
): string {
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return '—'

  const elapsedSeconds = (date.getTime() - now.getTime()) / 1000
  const absoluteSeconds = Math.abs(elapsedSeconds)
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' })

  if (absoluteSeconds < 60) return formatter.format(Math.round(elapsedSeconds), 'second')
  if (absoluteSeconds < 3600) return formatter.format(Math.round(elapsedSeconds / 60), 'minute')
  if (absoluteSeconds < 86400) return formatter.format(Math.round(elapsedSeconds / 3600), 'hour')
  if (absoluteSeconds < 7 * 86400) return formatter.format(Math.round(elapsedSeconds / 86400), 'day')
  return formatDate(date, locale)
}
