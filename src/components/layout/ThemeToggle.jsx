import { useSyncExternalStore } from 'react'
import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getTheme, setTheme, subscribe } from '../../utils/theme'

/** `withLabel` shows the words too, for menus and settings. */
export default function ThemeToggle({ withLabel = false, className = '' }) {
  const { t } = useTranslation()
  const dark = useSyncExternalStore(subscribe, getTheme) === 'dark'
  const label = t(dark ? 'theme.light' : 'theme.dark')
  const Icon = dark ? Sun : Moon

  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={label}
      title={label}
      className={`min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium hover:bg-page ${withLabel ? 'border border-line px-3' : ''} ${className || 'inline-flex'}`}
    >
      <Icon size={19} aria-hidden="true" />
      {withLabel && label}
    </button>
  )
}
