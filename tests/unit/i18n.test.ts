import { afterAll, describe, expect, it } from 'vitest'
import i18n from '../../frontend/src/lib/i18n'

describe('i18n runtime', () => {
  afterAll(async () => {
    await i18n.changeLanguage('en')
  })

  it('initializes synchronously with English resources', () => {
    expect(i18n.isInitialized).toBe(true)
    expect(i18n.t('settings.title')).toBe('Settings')
    expect(i18n.t('nav.home')).toBe('Home')
  })

  it('switches to French and interpolates counts and names', async () => {
    await i18n.changeLanguage('fr')
    expect(i18n.resolvedLanguage).toBe('fr')
    expect(i18n.t('settings.title')).toBe('Paramètres')
    expect(i18n.t('nav.encyclopedia')).toBe('Encyclopédie')
    expect(i18n.t('settings.questionsCount', { count: 10 })).toBe('10 questions')
    expect(i18n.t('breadcrumb.dinosaur', { id: 4 })).toBe('Dinosaure n°4')
    expect(i18n.t('quiz.questionOf', { current: 2, total: 5 })).toBe('Question 2 sur 5')
  })

  it('switches to each added language and interpolates counts', async () => {
    const expected = {
      es: { title: 'Configuración', questions: '10 preguntas' },
      de: { title: 'Einstellungen', questions: '10 Fragen' },
      pt: { title: 'Configurações', questions: '10 perguntas' },
      af: { title: 'Instellings', questions: '10 vrae' },
    } as const

    for (const [code, values] of Object.entries(expected)) {
      await i18n.changeLanguage(code)
      expect(i18n.resolvedLanguage).toBe(code)
      expect(i18n.t('settings.title'), code).toBe(values.title)
      expect(i18n.t('settings.questionsCount', { count: 10 }), code).toBe(
        values.questions,
      )
      expect(i18n.t('nav.home', { defaultValue: 'missing' }), code).not.toBe('missing')
    }
  })

  it('switches back to English and falls back to English for missing values', async () => {
    await i18n.changeLanguage('en')
    expect(i18n.t('settings.title')).toBe('Settings')
    expect(i18n.t('timeline.mappedCount', { count: 3 })).toBe('3 dinosaurs mapped')
    expect(i18n.t('nonexistent.key' as never)).toBe('nonexistent.key')
  })
})
