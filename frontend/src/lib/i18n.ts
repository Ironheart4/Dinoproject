// Bundled locale resources provide an offline fallback; public Storage bundles
// can override existing copy at runtime without a frontend deployment.
import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en'
import zhCN from '../locales/zh-CN'
import fr from '../locales/fr'
import es from '../locales/es'
import hi from '../locales/hi'
import ar from '../locales/ar'
import de from '../locales/de'
import pt from '../locales/pt'
import bn from '../locales/bn'
import ru from '../locales/ru'
import ur from '../locales/ur'
import id from '../locales/id'
import ja from '../locales/ja'
import ko from '../locales/ko'
import sw from '../locales/sw'
import af from '../locales/af'
import { SUPPORTED_LANGUAGES, loadPreferences } from './preferences'

export const resources = {
  en: { translation: en },
  'zh-CN': { translation: zhCN },
  fr: { translation: fr },
  es: { translation: es },
  hi: { translation: hi },
  ar: { translation: ar },
  de: { translation: de },
  pt: { translation: pt },
  bn: { translation: bn },
  ru: { translation: ru },
  ur: { translation: ur },
  id: { translation: id },
  ja: { translation: ja },
  ko: { translation: ko },
  sw: { translation: sw },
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
