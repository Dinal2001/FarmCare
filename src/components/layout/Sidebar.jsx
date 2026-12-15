import { Bird } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useFarmData } from '../../context/FarmDataContext'
import { daysBetween, todayISO } from '../../utils/format'
import { canOpen, NAV_ITEMS } from './navItems'

/** `compact` shows icons only between the md and lg breakpoints (tablets). */
export default function Sidebar({ compact = false, onNavigate }) {
  const { t } = useTranslation()
  const { data } = useFarmData()
  const { user } = useAuth()
  const batch = data.batches.filter((b) => b.status === 'active').at(-1)
  const labelClass = compact ? 'sr-only lg:not-sr-only' : ''

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-gradient-to-b from-primary to-[#0b2a1d] text-white">
      <div className={`flex h-20 shrink-0 items-center gap-3 px-5 ${compact ? 'justify-center lg:justify-start' : ''}`}>
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-primary shadow-lg">
          <Bird size={24} aria-hidden="true" />
        </span>
        <span className={labelClass}>
          <span className="block text-xl leading-tight font-bold">FarmCare</span>
          <span className="block text-xs text-white/65">{t('nav.tagline')}</span>
        </span>
      </div>

      <nav aria-label={t('nav.main')} className="flex flex-col gap-1 px-3 pb-4">
        {NAV_ITEMS.filter((item) => canOpen(user, item.path)).map(({ path, group, labelKey, icon: Icon }) => (
          <div key={path}>
            {group && (
              <p className={`px-3 pt-4 pb-1.5 text-xs font-medium text-white/50 ${compact ? 'hidden lg:block' : ''}`}>{t(group)}</p>
            )}
            <NavLink
              to={path}
              end={path === '/'}
              onClick={onNavigate}
              title={t(labelKey)}
              className={({ isActive }) =>
                `relative flex min-h-11 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${compact ? 'justify-center lg:justify-start' : ''} ${isActive ? 'bg-white text-primary shadow-lg' : 'text-white/80 hover:translate-x-1 hover:bg-white/10 hover:text-white'}`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={20} className={`shrink-0 ${isActive ? 'text-secondary' : ''}`} aria-hidden="true" />
                  <span className={labelClass}>{t(labelKey)}</span>
                  {isActive && <span className={`ml-auto size-2 rounded-full bg-accent ${compact ? 'hidden lg:block' : ''}`} />}
                </>
              )}
            </NavLink>
          </div>
        ))}
      </nav>

      {batch && (
        <div className={`mx-3 mt-auto mb-4 shrink-0 rounded-2xl border border-white/15 bg-white/10 p-4 ${compact ? 'hidden lg:block' : ''}`}>
          <p className="text-xs text-white/65">{t('batch.current')}</p>
          <p className="truncate text-sm font-semibold">{`${batch.code} – ${batch.name}`}</p>
          <p className="mt-1 text-2xl font-bold text-accent">{t('charts.day', { day: daysBetween(batch.receivedDate, todayISO()) })}</p>
        </div>
      )}
    </div>
  )
}
