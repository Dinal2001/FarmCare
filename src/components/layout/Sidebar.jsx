import { Bird } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { NAV_ITEMS } from './navItems'

/** `compact` shows icons only between the md and lg breakpoints (tablets). */
export default function Sidebar({ compact = false, onNavigate }) {
  const { t } = useTranslation()
  const labelClass = compact ? 'sr-only lg:not-sr-only' : ''

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-primary text-white">
      <div className={`flex h-16 shrink-0 items-center gap-3 px-5 ${compact ? 'justify-center lg:justify-start' : ''}`}>
        <span className="grid size-9 place-items-center rounded-lg bg-white/15">
          <Bird size={22} aria-hidden="true" />
        </span>
        <span className={`text-lg font-bold ${labelClass}`}>FarmCare</span>
      </div>
      <nav aria-label={t('nav.main')} className="flex flex-col gap-1 p-3">
        {NAV_ITEMS.map(({ path, labelKey, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end={path === '/'}
            onClick={onNavigate}
            title={t(labelKey)}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${compact ? 'justify-center lg:justify-start' : ''} ${isActive ? 'bg-white text-primary' : 'text-white/85 hover:bg-white/10'}`
            }
          >
            <Icon size={20} className="shrink-0" aria-hidden="true" />
            <span className={labelClass}>{t(labelKey)}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
