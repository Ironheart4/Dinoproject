import { describe, expect, it } from 'vitest'
import { formatLength, formatWeight } from '../../frontend/src/lib/measurements'

describe('measurements', () => {
  it('formats metric and imperial lengths with locale-aware numbers', () => {
    expect(formatLength(12, 'metric', 'en')).toBe('12 m')
    expect(formatLength(12.34, 'metric', 'en')).toBe('12.3 m')
    expect(formatLength(12.34, 'metric', 'fr')).toBe('12,3 m')
    expect(formatLength(10, 'imperial', 'en')).toBe('33 ft')
    expect(formatLength(1, 'imperial', 'en')).toBe('3.3 ft')
    expect(formatLength(1, 'imperial', 'fr')).toBe('3,3 ft')
    expect(formatLength('12.5', 'metric', 'en')).toBe('12.5 m')
  })

  it('formats metric and imperial weights with locale-aware numbers', () => {
    expect(formatWeight(500, 'metric', 'en')).toBe('500 kg')
    expect(formatWeight(500, 'metric', 'fr')).toBe('500 kg')
    expect(formatWeight(1000, 'metric', 'en')).toBe('1,000 kg')
    expect(formatWeight(100, 'imperial', 'en')).toBe('220 lb')
    expect(formatWeight(1000, 'imperial', 'en')).toBe('2,205 lb')
  })

  it('returns null for missing, zero, negative or invalid measurements', () => {
    for (const value of [null, undefined, '', 0, -5, 'abc', Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(formatLength(value, 'metric', 'en')).toBeNull()
      expect(formatLength(value, 'imperial', 'en')).toBeNull()
      expect(formatWeight(value, 'metric', 'en')).toBeNull()
      expect(formatWeight(value, 'imperial', 'en')).toBeNull()
    }
  })
})
