// i18n.ts — Static interface translations (no runtime translation API).
// Adding a language means adding a locale module and registering it here.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en'
import fr from '../locales/fr'
import es from '../locales/es'
import de from '../locales/de'
import pt from '../locales/pt'
import af from '../locales/af'
import { SUPPORTED_LANGUAGES, loadPreferences } from './preferences'

export const resources = {
  en: { translation: en },
  fr: { translation: fr },
  es: { translation: es },
  de: { translation: de },
  pt: { translation: pt },
  af: { translation: af },
}

if (!i18n.isInitialized) {
  void i18n.use(initReactI18next).init({
    resources,
    lng: loadPreferences().language,
    fallbackLng: 'en',
    supportedLngs: SUPPORTED_LANGUAGES.map((language) => language.code),
    initAsync: false,
    interpolation: { escapeValue: false },
    returnNull: false,
    react: { useSuspense: false },
  })
}

export default i18n
