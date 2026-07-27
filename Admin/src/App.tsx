import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// ─── Auth page: eagerly loaded ────────────────────────────────────────────────
import AdminLoginPage from './pages/auth/LoginPage';

import type { ComponentType } from 'react';

// ─── Helper for lazy imports with auto-retry on new deployment chunks ──────────
function lazyWithRetry<T extends ComponentType<any>>(
  componentImport: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    const pageHasBeenRefreshed = sessionStorage.getItem('chunk_retry_refreshed') === 'true';
    try {
      const component = await componentImport();
      sessionStorage.removeItem('chunk_retry_refreshed');
      return component;
    } catch (error) {
      if (!pageHasBeenRefreshed) {
        sessionStorage.setItem('chunk_retry_refreshed', 'true');
        window.location.reload();
      }
      throw error;
    }
  });
}

// ─── App pages: lazy loaded with retry ────────────────────────────────────────
const DashboardPage     = lazyWithRetry(() => import('./pages/dashboard/DashboardPage'));
const ProgramsPage      = lazyWithRetry(() => import('./pages/programs/ProgramsPage'));
const EventsPage        = lazyWithRetry(() => import('./pages/events/EventsPage'));
const RegistrationsPage = lazyWithRetry(() => import('./pages/registrations/RegistrationsPage'));
const SubmissionsPage   = lazyWithRetry(() => import('./pages/submissions/SubmissionsPage'));
const JudgesPage        = lazyWithRetry(() => import('./pages/judges/JudgesPage'));
const GradingPage       = lazyWithRetry(() => import('./pages/grading/GradingPage'));
const AnalyticsPage     = lazyWithRetry(() => import('./pages/analytics/AnalyticsPage'));
const UsersPage         = lazyWithRetry(() => import('./pages/users/UsersPage'));

function PageLoader() {
  return (
    <div className="page-loader">
      <div className="spinner" />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: '#1a1a2e',
            color: '#f0f0f8',
            border: '1px solid rgba(255,255,255,0.07)',
            borderRadius: '10px',
            fontSize: '0.875rem',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#1a1a2e' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#1a1a2e' } },
          duration: 3500,
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<AdminLoginPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<ErrorBoundary><AdminLayout /></ErrorBoundary>}>
              <Route path="/dashboard"
                element={<Suspense fallback={<PageLoader />}><DashboardPage /></Suspense>}
              />
              <Route path="/users"
                element={<Suspense fallback={<PageLoader />}><UsersPage /></Suspense>}
              />
              <Route path="/programs"
                element={<Suspense fallback={<PageLoader />}><ProgramsPage /></Suspense>}
              />
              <Route path="/events"
                element={<Suspense fallback={<PageLoader />}><EventsPage /></Suspense>}
              />
              <Route path="/registrations"
                element={<Suspense fallback={<PageLoader />}><RegistrationsPage /></Suspense>}
              />
              <Route path="/submissions"
                element={<Suspense fallback={<PageLoader />}><SubmissionsPage /></Suspense>}
              />
              <Route path="/judges"
                element={<Suspense fallback={<PageLoader />}><JudgesPage /></Suspense>}
              />
              <Route path="/grading"
                element={<Suspense fallback={<PageLoader />}><GradingPage /></Suspense>}
              />
              <Route path="/analytics"
                element={<Suspense fallback={<PageLoader />}><AnalyticsPage /></Suspense>}
              />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
