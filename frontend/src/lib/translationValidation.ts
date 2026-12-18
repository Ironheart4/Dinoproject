import en from '../locales/en'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)]
    .map((match) => match[1])
    .sort()
}

function matchesEnglishStructure(reference: unknown, candidate: unknown): boolean {
  if (typeof reference === 'string') {
    return (
      typeof candidate === 'string' &&
      candidate.trim().length > 0 &&
      JSON.stringify(placeholders(reference)) === JSON.stringify(placeholders(candidate))
    )
  }

  if (!isRecord(reference) || !isRecord(candidate)) return false
  const expectedKeys = Object.keys(reference).sort()
  if (JSON.stringify(Object.keys(candidate).sort()) !== JSON.stringify(expectedKeys)) {
    return false
  }

  return expectedKeys.every((key) =>
    matchesEnglishStructure(reference[key], candidate[key]),
  )
}

export function isValidTranslationBundle(value: unknown): value is Record<string, unknown> {
  return isRecord(value) && matchesEnglishStructure(en, value)
}
