import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  applyPreferencesToDocument,
  isRightToLeftLanguage,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from '../../frontend/src/lib/preferences'

function fakeStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem(key: string) {
      return data.has(key) ? data.get(key)! : null
    },
    setItem(key: string, value: string) {
      data.set(key, value)
    },
  }
}

describe('preferences', () => {
  it('uses safe defaults when nothing is stored', () => {
    expect(loadPreferences(fakeStorage())).toEqual(DEFAULT_PREFERENCES)
    expect(loadPreferences(null)).toEqual(DEFAULT_PREFERENCES)
  })

  it('normalizes invalid, partial and malformed values back to defaults', () => {
    expect(normalizePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences('corrupt')).toEqual(DEFAULT_PREFERENCES)
    expect(
      normalizePreferences({
        language: 'xx',
        textSize: 'huge',
        defaultQuizLength: 12,
        showDinoBot: 'yes',
        units: 'nautical',
      }),
    ).toEqual(DEFAULT_PREFERENCES)

    expect(
      normalizePreferences({
        language: 'de',
        textSize: 'large',
        defaultQuizLength: 20,
        showDinoBot: false,
        units: 'imperial',
      }),
    ).toEqual({
      language: 'de',
      textSize: 'large',
      defaultQuizLength: 20,
      showDinoBot: false,
      units: 'imperial',
    })
  })

  it('keeps the supported languages limited to languages with translations', () => {
    expect(SUPPORTED_LANGUAGES.map((language) => language.code)).toEqual([
      'en',
      'zh-CN',
      'es',
      'hi',
      'ar',
      'fr',
      'pt',
      'bn',
      'ru',
      'ur',
      'id',
      'de',
      'ja',
      'ko',
      'sw',
      'af',
    ])
  })

  it('accepts every supported language code', () => {
    for (const { code } of SUPPORTED_LANGUAGES) {
      expect(normalizePreferences({ language: code }).language).toBe(code)
    }
  })

  it('loads valid saved preferences and survives corrupt JSON or storage errors', () => {
    const storage = fakeStorage({
      [PREFERENCES_STORAGE_KEY]: JSON.stringify({
        language: 'fr',
        textSize: 'large',
        defaultQuizLength: 15,
        showDinoBot: false,
        units: 'imperial',
      }),
    })
    expect(loadPreferences(storage)).toEqual({
      language: 'fr',
      textSize: 'large',
      defaultQuizLength: 15,
      showDinoBot: false,
      units: 'imperial',
    })

    expect(loadPreferences(fakeStorage({ [PREFERENCES_STORAGE_KEY]: '{not-json' }))).toEqual(
      DEFAULT_PREFERENCES,
    )

    const throwingStorage = {
      getItem() {
        throw new Error('storage unavailable')
      },
    }
    expect(loadPreferences(throwingStorage)).toEqual(DEFAULT_PREFERENCES)
  })

  it('saves normalized preferences under the preferences storage key', () => {
    const storage = fakeStorage()
    savePreferences(
      {
        language: 'en',
        textSize: 'large',
        defaultQuizLength: 7,
        showDinoBot: false,
        units: 'metric',
      },
      storage,
    )

    expect(JSON.parse(storage.data.get(PREFERENCES_STORAGE_KEY)!)).toEqual({
      language: 'en',
      textSize: 'large',
      defaultQuizLength: 7,
      showDinoBot: false,
      units: 'metric',
    })

    const throwingStorage = {
      setItem() {
        throw new Error('quota exceeded')
      },
    }
    expect(() =>
      savePreferences(DEFAULT_PREFERENCES, throwingStorage),
    ).not.toThrow()
  })

  it('applies language and text size to the document root', () => {
    const fakeDocument = {
      documentElement: { lang: '', dir: '', dataset: {} as DOMStringMap },
    }
    applyPreferencesToDocument(
      {
        language: 'fr',
        textSize: 'large',
        defaultQuizLength: 10,
        showDinoBot: true,
        units: 'metric',
      },
      fakeDocument,
    )
    expect(fakeDocument.documentElement.lang).toBe('fr')
    expect(fakeDocument.documentElement.dir).toBe('ltr')
    expect(fakeDocument.documentElement.dataset.textSize).toBe('large')

    applyPreferencesToDocument(
      { ...DEFAULT_PREFERENCES, language: 'ar' },
      fakeDocument,
    )
    expect(fakeDocument.documentElement.dir).toBe('rtl')
    expect(isRightToLeftLanguage('ur')).toBe(true)
    expect(isRightToLeftLanguage('en')).toBe(false)

    applyPreferencesToDocument(DEFAULT_PREFERENCES, null)
  })
})
