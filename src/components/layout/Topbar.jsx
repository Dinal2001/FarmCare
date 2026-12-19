import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Bell, LogOut, Menu, UserRound } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import { useFarmData } from '../../context/FarmDataContext'
import { upcomingReminders } from '../../utils/reminders'
import { feedOutlook } from '../../../shared/calculations'
import { formatNumber } from '../../utils/format'
import ConfirmDialog from '../common/ConfirmDialog'
import FarmSwitcher from './FarmSwitcher'
import LanguageSwitcher from './LanguageSwitcher'
import ThemeToggle from './ThemeToggle'
import { NAV_ITEMS } from './navItems'

const iconButton = 'relative grid size-11 cursor-pointer place-items-center rounded-lg hover:bg-page'
const panel = 'absolute top-full right-0 z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-card p-3 shadow-lg'

export default function Topbar({ onOpenMenu }) {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const { user, logout, isDemo } = useAuth()
  const { data } = useFarmData()
  const [openPanel, setOpenPanel] = useState(null)
  const [confirmLogout, setConfirmLogout] = useState(false)
  const actionsRef = useRef(null)

  const activeIds = data.batches.filter((b) => b.status === 'active').map((b) => b.id)
  const outlook = feedOutlook(data.feedPurchases, data.dailyRecords, activeIds, data.farmType)
  const reminders = upcomingReminders(data)
  const page = NAV_ITEMS.find((i) => i.path === pathname)
  const title = t(page?.labelKey ?? 'common.notFound')
  const PageIcon = page?.icon

  useEffect(() => {
    if (!openPanel) return undefined
    const onPointer = (e) => !actionsRef.current.contains(e.target) && setOpenPanel(null)
    const onKey = (e) => e.key === 'Escape' && setOpenPanel(null)
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [openPanel])

  const toggle = (name) => setOpenPanel((current) => (current === name ? null : name))

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-card/85 px-3 backdrop-blur-md sm:px-6">
      <button type="button" onClick={onOpenMenu} aria-label={t('topbar.openMenu')} className={`${iconButton} shrink-0 md:hidden`}>
        <Menu size={22} aria-hidden="true" />
      </button>
      {PageIcon && (
        <span className="hidden size-10 shrink-0 place-items-center rounded-xl bg-secondary/10 text-secondary sm:grid">
          <PageIcon size={20} aria-hidden="true" />
        </span>
      )}
      <h1 className="line-clamp-2 min-w-0 flex-1 text-sm leading-tight font-semibold sm:text-xl">{title}</h1>
      <FarmSwitcher className="hidden sm:flex" />
      <LanguageSwitcher />
      {/* On phones this lives in the profile menu, to leave room for the title. */}
      <ThemeToggle className="hidden sm:inline-flex" />
      <div ref={actionsRef} className="relative flex items-center">
        <button type="button" onClick={() => toggle('alerts')} aria-expanded={openPanel === 'alerts'} aria-label={t('topbar.notifications')} className={iconButton}>
          <Bell size={20} aria-hidden="true" />
          {(outlook.isLow || reminders.length > 0) && <span className="absolute top-2 right-2 size-2.5 rounded-full border-2 border-card bg-danger" />}
        </button>
        <button type="button" onClick={() => toggle('profile')} aria-expanded={openPanel === 'profile'} aria-label={t('topbar.profile')} className={iconButton}>
          <span className="grid size-8 place-items-center rounded-full bg-primary text-white">
            <UserRound size={17} aria-hidden="true" />
          </span>
        </button>

        {openPanel === 'alerts' && (
          <div className={panel}>
            <p className="mb-2 text-sm font-semibold">{t('topbar.notifications')}</p>
            {outlook.isLow ? (
              <p className="flex gap-2 text-sm">
                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                {outlook.type ? t('alerts.lowStockType', { type: t(`feedTypes.${outlook.type}`), kg: formatNumber(outlook.remaining) }) : t('alerts.lowStock', { kg: formatNumber(outlook.remaining) })}
              </p>
            ) : (
              !reminders.length && <p className="text-sm text-muted">{t('topbar.noNotifications')}</p>
            )}
            {reminders.map((r) => (
              <p key={r.id} className="mt-2 text-sm">{`${t('pages.reminders')}: ${r.title} – ${r.nextDate}`}</p>
            ))}
          </div>
        )}
        {openPanel === 'profile' && (
          <div className={panel}>
            <p className="text-sm font-semibold">{user.name}</p>
            <p className="mb-2 text-xs text-muted">{t(`roles.${user.role}`)}</p>
            <FarmSwitcher className="mb-2 flex sm:hidden" />
            <ThemeToggle withLabel className="mb-1 flex w-full sm:hidden" />
            <button
              type="button"
              onClick={() => {
                setOpenPanel(null)
                setConfirmLogout(true)
              }}
              className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-medium text-danger hover:bg-page"
            >
              <LogOut size={18} aria-hidden="true" />
              {t('topbar.logout')}
            </button>
          </div>
        )}
      </div>

      {confirmLogout && (
        <ConfirmDialog
          title={t('topbar.logout')}
          message={t(isDemo ? 'topbar.logoutConfirmDemo' : 'topbar.logoutConfirm')}
          confirmLabel={t('topbar.logout')}
          onConfirm={logout}
          onCancel={() => setConfirmLogout(false)}
        />
      )}
    </header>
  )
}
