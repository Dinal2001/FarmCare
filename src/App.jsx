import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import MainLayout from './components/layout/MainLayout'
import Loading from './components/common/Loading'
import Login from './pages/Login'
import NotFound from './pages/NotFound'
import { useAuth } from './context/AuthContext'
import { FarmDataProvider } from './context/FarmDataContext'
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

export default function App() {
  const { user, ready, isDemo } = useAuth()
  if (!ready) return <Loading />
  if (!user) return <Login />

  return (
    <FarmDataProvider key={user.uid} isDemo={isDemo}>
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
