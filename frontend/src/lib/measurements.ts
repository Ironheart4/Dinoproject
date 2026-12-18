// measurements.ts — Convert and format dinosaur measurements according to the
// user's saved measurement-unit preference.
export type MeasurementUnits = 'metric' | 'imperial'

const FEET_PER_METER = 3.280839895
const POUNDS_PER_KILOGRAM = 2.2046226218

function toFiniteNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null
}

function formatAmount(value: number, locale: string, maximumFractionDigits: number): string {
  return new Intl.NumberFormat(locale || 'en', { maximumFractionDigits }).format(value)
}

export function formatLength(
  meters: number | string | null | undefined,
  units: MeasurementUnits,
  locale: string,
): string | null {
  const value = toFiniteNumber(meters)
  if (value === null) return null

  if (units === 'imperial') {
    const feet = value * FEET_PER_METER
    return `${formatAmount(feet, locale, feet >= 10 ? 0 : 1)} ft`
  }

  return `${formatAmount(value, locale, 1)} m`
}

export function formatWeight(
  kilograms: number | string | null | undefined,
  units: MeasurementUnits,
  locale: string,
): string | null {
  const value = toFiniteNumber(kilograms)
  if (value === null) return null

  if (units === 'imperial') {
    const pounds = value * POUNDS_PER_KILOGRAM
    return `${formatAmount(pounds, locale, 0)} lb`
  }

  return `${formatAmount(value, locale, 0)} kg`
}
