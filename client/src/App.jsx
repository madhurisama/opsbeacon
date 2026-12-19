import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout.jsx'
import { ProtectedRoute, PublicRoute } from './features/auth/RouteGuards.jsx'
import { LoginPage } from './features/auth/LoginPage.jsx'
import { RegisterPage } from './features/auth/RegisterPage.jsx'
import { IncidentDetailPage } from './features/incidents/IncidentDetailPage.jsx'
import { IncidentsPage } from './features/incidents/IncidentsPage.jsx'
import { ServicesPage } from './features/services/ServicesPage.jsx'

const AnalyticsPage = lazy(() =>
  import('./features/analytics/AnalyticsPage.jsx').then((module) => ({
    default: module.AnalyticsPage,
  })),
)
const OverviewPage = lazy(() =>
  import('./features/dashboard/OverviewPage.jsx').then((module) => ({
    default: module.OverviewPage,
  })),
)

function App() {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading workspace…</div>}>
      <Routes>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<OverviewPage />} />
            <Route path="services" element={<ServicesPage />} />
            <Route path="incidents" element={<IncidentsPage />} />
            <Route path="incidents/:id" element={<IncidentDetailPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}

export default App
