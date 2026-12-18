// preferences.ts — Pure preference types, validation and browser persistence.
// Kept free of React/JSX so the normalization rules can be unit tested.
export const PREFERENCES_STORAGE_KEY = 'dino-preferences'

export const SUPPORTED_LANGUAGES = [
  { code: 'en', labelKey: 'settings.languageEn' },
  { code: 'zh-CN', labelKey: 'settings.languageZhCn' },
  { code: 'es', labelKey: 'settings.languageEs' },
  { code: 'hi', labelKey: 'settings.languageHi' },
  { code: 'ar', labelKey: 'settings.languageAr' },
  { code: 'fr', labelKey: 'settings.languageFr' },
  { code: 'pt', labelKey: 'settings.languagePt' },
  { code: 'bn', labelKey: 'settings.languageBn' },
  { code: 'ru', labelKey: 'settings.languageRu' },
  { code: 'ur', labelKey: 'settings.languageUr' },
  { code: 'id', labelKey: 'settings.languageId' },
  { code: 'de', labelKey: 'settings.languageDe' },
  { code: 'ja', labelKey: 'settings.languageJa' },
  { code: 'ko', labelKey: 'settings.languageKo' },
  { code: 'sw', labelKey: 'settings.languageSw' },
  { code: 'af', labelKey: 'settings.languageAf' },
] as const

export type Language = (typeof SUPPORTED_LANGUAGES)[number]['code']

export function isLanguage(value: unknown): value is Language {
  return (
    typeof value === 'string' &&
    SUPPORTED_LANGUAGES.some((language) => language.code === value)
  )
}

export function isRightToLeftLanguage(language: Language): boolean {
  return language === 'ar' || language === 'ur'
}

export const TEXT_SIZES = ['default', 'large'] as const
export type TextSize = (typeof TEXT_SIZES)[number]

export const QUIZ_LENGTHS = [5, 7, 10, 15, 20] as const
export type QuizLength = (typeof QUIZ_LENGTHS)[number]

export const MEASUREMENT_UNITS = ['metric', 'imperial'] as const
export type MeasurementUnits = (typeof MEASUREMENT_UNITS)[number]

export interface Preferences {
  language: Language
  textSize: TextSize
  defaultQuizLength: QuizLength
  showDinoBot: boolean
  units: MeasurementUnits
}

export const DEFAULT_PREFERENCES: Preferences = {
  language: 'en',
  textSize: 'default',
  defaultQuizLength: 10,
  showDinoBot: true,
  units: 'metric',
}

type StorageReader = Pick<Storage, 'getItem'>
type StorageWriter = Pick<Storage, 'setItem'>

function browserStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function normalizePreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return { ...DEFAULT_PREFERENCES }
  const raw = value as Record<string, unknown>

  const language = SUPPORTED_LANGUAGES.some((item) => item.code === raw.language)
    ? (raw.language as Language)
    : DEFAULT_PREFERENCES.language
  const textSize = TEXT_SIZES.includes(raw.textSize as TextSize)
    ? (raw.textSize as TextSize)
    : DEFAULT_PREFERENCES.textSize
  const defaultQuizLength = QUIZ_LENGTHS.includes(raw.defaultQuizLength as QuizLength)
    ? (raw.defaultQuizLength as QuizLength)
    : DEFAULT_PREFERENCES.defaultQuizLength
  const showDinoBot =
    typeof raw.showDinoBot === 'boolean' ? raw.showDinoBot : DEFAULT_PREFERENCES.showDinoBot
  const units = MEASUREMENT_UNITS.includes(raw.units as MeasurementUnits)
    ? (raw.units as MeasurementUnits)
    : DEFAULT_PREFERENCES.units

  return { language, textSize, defaultQuizLength, showDinoBot, units }
}

export function loadPreferences(storage: StorageReader | null = browserStorage()): Preferences {
  if (!storage) return { ...DEFAULT_PREFERENCES }

  try {
    const raw = storage.getItem(PREFERENCES_STORAGE_KEY)
    if (!raw) return { ...DEFAULT_PREFERENCES }
    return normalizePreferences(JSON.parse(raw))
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

export function savePreferences(
  preferences: Preferences,
  storage: StorageWriter | null = browserStorage(),
): void {
  if (!storage) return
  try {
    storage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(normalizePreferences(preferences)))
  } catch {
    // Storage can be unavailable (private mode/quota); preferences still apply for this session.
  }
}

export function applyPreferencesToDocument(
  preferences: Preferences,
  doc: { documentElement: Pick<HTMLElement, 'lang' | 'dir' | 'dataset'> } | null =
    typeof document !== 'undefined'
    ? document
    : null,
): void {
  if (!doc) return
  doc.documentElement.lang = preferences.language
  doc.documentElement.dir = isRightToLeftLanguage(preferences.language) ? 'rtl' : 'ltr'
  doc.documentElement.dataset.textSize = preferences.textSize
}
