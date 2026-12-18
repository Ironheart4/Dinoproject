import { describe, expect, it } from 'vitest'
import en from '../../frontend/src/locales/en'
import fr from '../../frontend/src/locales/fr'
import es from '../../frontend/src/locales/es'
import de from '../../frontend/src/locales/de'
import pt from '../../frontend/src/locales/pt'
import af from '../../frontend/src/locales/af'
import { SUPPORTED_LANGUAGES } from '../../frontend/src/lib/preferences'

type LocaleTree = { [key: string]: string | LocaleTree }

function flatten(tree: LocaleTree, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') {
      result[path] = value
    } else {
      Object.assign(result, flatten(value, path))
    }
  }
  return result
}

function placeholders(value: string): string[] {
  return [...value.matchAll(/\{\{(\w+)\}\}/g)].map((match) => match[1]).sort()
}

const locales = { en, fr, es, de, pt, af }
const flatLocales = Object.fromEntries(
  Object.entries(locales).map(([code, tree]) => [
    code,
    flatten(tree as unknown as LocaleTree),
  ]),
) as Record<keyof typeof locales, Record<string, string>>
const enFlat = flatLocales.en

describe('locale resources', () => {
  it('has identical key sets across all languages', () => {
    for (const [code, flat] of Object.entries(flatLocales)) {
      expect(Object.keys(flat).sort(), code).toEqual(Object.keys(enFlat).sort())
    }
  })

  it('has no empty translations', () => {
    for (const [code, flat] of Object.entries(flatLocales)) {
      for (const [key, value] of Object.entries(flat)) {
        expect(value.trim(), `${code}:${key}`).not.toBe('')
      }
    }
  })

  it('keeps interpolation placeholders consistent between languages', () => {
    for (const [code, flat] of Object.entries(flatLocales)) {
      for (const key of Object.keys(enFlat)) {
        expect(placeholders(flat[key]), `${code}:${key}`).toEqual(
          placeholders(enFlat[key]),
        )
      }
    }
  })

  it('every supported interface language has a locale resource', () => {
    expect(Object.keys(locales)).toEqual(
      SUPPORTED_LANGUAGES.map((language) => language.code),
    )
  })

  it('has a translation for every language selector label', () => {
    for (const { labelKey } of SUPPORTED_LANGUAGES) {
      for (const [code, flat] of Object.entries(flatLocales)) {
        expect(flat[labelKey], `${code}:${labelKey}`).toBeTruthy()
      }
    }
  })

  it('includes labels used by the working preferences controls and quizzes', () => {
    expect(enFlat['settings.language']).toBeTruthy()
    expect(enFlat['settings.textSize']).toBeTruthy()
    expect(enFlat['settings.defaultQuizLength']).toBeTruthy()
    expect(enFlat['settings.showDinoBot']).toBeTruthy()
    expect(enFlat['settings.units']).toBeTruthy()
    expect(enFlat['quiz.questionsCount']).toContain('{{count}}')
    expect(flatLocales.fr['settings.language']).toBe("Langue de l'interface")
    expect(flatLocales.es['settings.title']).toBe('Configuración')
    expect(flatLocales.de['settings.title']).toBe('Einstellungen')
    expect(flatLocales.pt['settings.title']).toBe('Configurações')
    expect(flatLocales.af['settings.title']).toBe('Instellings')
  })
})
