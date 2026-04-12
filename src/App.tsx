import { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useUserStore } from './stores/userStore'
import OnboardingPage    from './features/onboarding/OnboardingPage'
import DashboardPage     from './features/dashboard/DashboardPage'
import TaskListPage      from './features/tasks/TaskListPage'
import FocusSessionPage  from './features/focus/FocusSessionPage'
import SettingsPage      from './features/settings/SettingsPage'
import AboutPage         from './features/about/AboutPage'
import NavBar            from './shared/components/NavBar'

// ─── Route → document title ────────────────────────────────────────────────────

const ROUTE_TITLES: Record<string, string> = {
  '/':           'Dashboard — Moro',
  '/tasks':      'Tasks — Moro',
  '/focus':      'Focus — Moro',
  '/settings':   'Settings — Moro',
  '/about':      'About — Moro',
  '/onboarding': 'Welcome — Moro',
}

function TitleUpdater() {
  const location = useLocation()
  useEffect(() => {
    document.title = ROUTE_TITLES[location.pathname] ?? 'Moro'
  }, [location.pathname])
  return null
}

// ─── Guards ────────────────────────────────────────────────────────────────────

function RequireOnboarding({ children }: { children: React.ReactNode }) {
  const onboardingComplete = useUserStore(s => s.onboardingComplete)
  if (!onboardingComplete) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

// ─── App shell with nav ────────────────────────────────────────────────────────

function AppShell() {
  const location           = useLocation()
  const onboardingComplete = useUserStore(s => s.onboardingComplete)
  const showNav            = onboardingComplete && location.pathname !== '/onboarding'

  return (
    <div className="flex flex-col min-h-screen">
      <TitleUpdater />
      {showNav && <NavBar />}

      {/* Page content — fade-in on route change */}
      <main
        className="flex-1"
        key={location.pathname}
        style={{ animation: 'fadeIn 180ms ease-out' }}
      >
        <Routes>
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route
            path="/"
            element={
              <RequireOnboarding>
                <DashboardPage />
              </RequireOnboarding>
            }
          />
          <Route
            path="/tasks"
            element={
              <RequireOnboarding>
                <TaskListPage />
              </RequireOnboarding>
            }
          />
          <Route
            path="/focus"
            element={
              <RequireOnboarding>
                <FocusSessionPage />
              </RequireOnboarding>
            }
          />
          <Route
            path="/settings"
            element={
              <RequireOnboarding>
                <SettingsPage />
              </RequireOnboarding>
            }
          />
          <Route path="/about" element={<AboutPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  )
}
