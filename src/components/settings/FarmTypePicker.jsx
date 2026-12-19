import { Bird, Egg } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const TYPES = [
  ['broiler', Bird],
  ['layer', Egg],
]

/** Two large choices. `value` is the one selected now. */
export default function FarmTypePicker({ value, onPick, disabled }) {
  const { t } = useTranslation()
  return (
    <div className="grid gap-3 sm:grid-cols-2" role="group" aria-label={t('settings.farmType')}>
      {TYPES.map(([type, Icon]) => (
        <button
          key={type}
          type="button"
          disabled={disabled}
          aria-pressed={value === type}
          onClick={() => onPick(type)}
          className="flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border-2 border-line bg-card p-4 text-left transition hover:border-secondary disabled:cursor-not-allowed disabled:opacity-60 aria-pressed:border-secondary aria-pressed:bg-page"
        >
          <Icon size={26} className="mt-0.5 shrink-0 text-secondary" aria-hidden="true" />
          <span>
            <span className="block font-semibold">{t(`setup.${type}`)}</span>
            <span className="block text-sm text-muted">{t(`setup.${type}Note`)}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
