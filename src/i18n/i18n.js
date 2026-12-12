import i18n from 'i18next'
import LanguageDetector from 'i18next-browser-languagedetector'
import { initReactI18next } from 'react-i18next'
import en from '../locales/en/translation.json'
import si from '../locales/si/translation.json'

const setDocumentLanguage = (lng) => {
  document.documentElement.lang = lng
}

i18n.on('languageChanged', setDocumentLanguage)

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, si: { translation: si } },
    supportedLngs: ['en', 'si'],
    fallbackLng: 'en',
    load: 'languageOnly',
    detection: {
      order: ['localStorage'],
      lookupLocalStorage: 'farmcare.language',
      caches: ['localStorage'],
    },
    interpolation: { escapeValue: false },
  })

export default i18n
