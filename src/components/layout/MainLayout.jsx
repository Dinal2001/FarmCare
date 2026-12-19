import { useCallback, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useFarmData } from '../../context/FarmDataContext'
import Button from '../common/Button'
import Card from '../common/Card'
import Loading from '../common/Loading'
import FarmTypeSetup from '../settings/FarmTypeSetup'
import MobileMenu from './MobileMenu'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function MainLayout() {
  const { t } = useTranslation()
  const { data, isSampleData, status, reload } = useFarmData()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  return (
    <div className="min-h-dvh md:pl-20 lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-20 md:block lg:w-64">
        <Sidebar compact />
      </aside>
      {menuOpen && <MobileMenu onClose={closeMenu} />}
      <Topbar onOpenMenu={() => setMenuOpen(true)} />
      {isSampleData && (
        <p className="border-b border-warning/40 bg-warning/15 px-4 py-2 text-center text-xs font-medium">
          {t('common.sampleBanner')}
        </p>
      )}
      <main className="mx-auto max-w-7xl p-3 pb-20 sm:p-6">
        {status === 'loading' && <Loading />}
        {status === 'error' && (
          <Card className="mx-auto max-w-lg text-center">
            <p role="alert" className="mb-3 text-sm">{t('common.loadError')}</p>
            <Button onClick={reload}>{t('common.retry')}</Button>
          </Card>
        )}
        {status === 'ready' && !data.farmType && <FarmTypeSetup />}
        {status === 'ready' && data.farmType && (
          <div key={pathname} className="animate-page">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  )
}
