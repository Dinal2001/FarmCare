import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import Loading from './components/common/Loading'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import { useAuth } from './context/AuthContext'
import { FarmDataProvider } from './context/FarmDataContext'
import { FarmsProvider, useFarms } from './context/FarmsContext'
import { setActiveFarm } from './services/api'
import Button from './components/common/Button'
import Card from './components/common/Card'
import { useTranslation } from 'react-i18next'
import { canOpen } from './components/layout/navItems'

const PAGES = {
  '/': lazy(() => import('./pages/Dashboard')),
  '/batches': lazy(() => import('./pages/Batches')),
  '/daily-records': lazy(() => import('./pages/DailyRecords')),
  '/feed': lazy(() => import('./pages/FeedManagement')),
  '/expenses-sales': lazy(() => import('./pages/ExpensesSales')),
  '/health': lazy(() => import('./pages/HealthRecords')),
  '/reports': lazy(() => import('./pages/Reports')),
  '/settings': lazy(() => import('./pages/Settings')),
}

/** Waits for the owner's farm list, then loads the data of the chosen farm. */
function FarmShell() {
  const { t } = useTranslation()
  const { user, isDemo } = useAuth()
  const { multi, ready, failed, selected, refresh } = useFarms()
  setActiveFarm(multi ? selected : null)

  if (!ready) {
    if (!failed) return <Loading />
    return (
      <Card className="mx-auto mt-10 max-w-lg text-center">
        <p role="alert" className="mb-3 text-sm">{t('common.loadError')}</p>
        <Button onClick={refresh}>{t('common.retry')}</Button>
      </Card>
    )
  }

  return (
    <FarmDataProvider key={`${user.uid}:${selected}`} isDemo={isDemo}>
      <Routes>
        <Route element={<MainLayout />}>
          {Object.entries(PAGES).filter(([path]) => canOpen(user, path)).map(([path, Page]) => (
            <Route
              key={path}
              path={path}
              element={
                <Suspense fallback={<Loading />}>
                  <Page />
                </Suspense>
              }
            />
          ))}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </FarmDataProvider>
  )
}

export default function App() {
  const { user, ready } = useAuth()
  if (!ready) return <Loading />
  if (!user) return <Login />

  return (
    <FarmsProvider key={user.uid}>
      <FarmShell />
    </FarmsProvider>
  )
}
