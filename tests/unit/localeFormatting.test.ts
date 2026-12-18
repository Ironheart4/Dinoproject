import { describe, expect, it } from 'vitest'
import {
  formatDate,
  formatNumber,
  formatRelativeDate,
  formatTime,
} from '../../frontend/src/lib/localeFormatting'

describe('locale formatting', () => {
  const date = new Date('2024-01-02T15:04:00.000Z')

  it('formats dates, times, and numbers with the selected locale', () => {
    expect(formatDate(date, 'en-US')).not.toBe(formatDate(date, 'de-DE'))
    expect(formatTime(date, 'en-US')).not.toBe(formatTime(date, 'de-DE'))
    expect(formatNumber(1234.5, 'en-US')).toBe('1,234.5')
    expect(formatNumber(1234.5, 'de-DE')).toBe('1.234,5')
  })

  it('formats relative dates with locale-aware units and handles invalid dates', () => {
    const now = new Date('2024-01-02T15:04:00.000Z')
    const recent = new Date(now.getTime() - 3 * 60 * 60 * 1000)

    expect(formatRelativeDate(recent, 'fr-FR', now)).not.toContain('ago')
    expect(formatDate('not-a-date', 'en-US')).toBe('—')
    expect(formatRelativeDate('not-a-date', 'en-US', now)).toBe('—')
  })
})
