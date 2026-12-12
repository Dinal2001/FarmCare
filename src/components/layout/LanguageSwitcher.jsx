import { useTranslation } from 'react-i18next'

// Each language is always written in its own script, so it can be found by
// someone who cannot read the current one.
const LANGUAGES = [
  { code: 'en', short: 'EN', label: 'English' },
  { code: 'si', short: 'සිං', label: 'සිංහල' },
]

export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  return (
    <div role="group" aria-label={t('topbar.language')} className="flex rounded-lg border border-line bg-page p-0.5">
      {LANGUAGES.map(({ code, short, label }) => {
        const active = i18n.resolvedLanguage === code
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            aria-label={label}
            onClick={() => i18n.changeLanguage(code)}
            className={`min-h-10 min-w-10 cursor-pointer rounded-md px-2 text-xs font-semibold sm:px-3 ${active ? 'bg-primary text-white' : 'text-muted hover:text-ink'}`}
          >
            <span className="sm:hidden">{short}</span>
            <span className="hidden sm:inline">{label}</span>
          </button>
        )
      })}
    </div>
  )
}
