import { supabase } from './supabase'
import i18n from './i18n'
import type { Language } from './preferences'
import { isValidTranslationBundle } from './translationValidation'

export async function loadRemoteTranslations(language: Language): Promise<void> {
  const { data } = supabase.storage
    .from('translations')
    .getPublicUrl(`${language}.json`)
  const url = new URL(data.publicUrl)
  url.searchParams.set('v', String(Date.now()))

  const response = await fetch(url, { cache: 'no-store' })
  if (!response.ok) {
    throw new Error(`Translation download failed for ${language} (HTTP ${response.status}).`)
  }

  const bundle: unknown = await response.json()
  if (!isValidTranslationBundle(bundle)) {
    throw new Error(`The remote ${language} translation file has invalid keys or placeholders.`)
  }

  i18n.addResourceBundle(language, 'translation', bundle, true, true)
}
