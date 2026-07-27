import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute';
import { MobileLayout } from './components/layout/MobileLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// ─── Auth pages: eagerly loaded (tiny, needed on first paint) ─────────────────
import LoginPage         from './pages/auth/LoginPage';
import RegisterPage      from './pages/auth/RegisterPage';
import OAuthCallbackPage from './pages/auth/OAuthCallbackPage';

// ─── App pages: lazy loaded (chunk fetched only when route is first visited) ──
const DashboardPage         = lazy(() => import('./pages/dashboard/DashboardPage'));
const BrowseProgramsPage    = lazy(() => import('./pages/programs/BrowseProgramsPage'));
const ProgramDetailPage     = lazy(() => import('./pages/programs/ProgramDetailPage'));
const EventDetailPage       = lazy(() => import('./pages/events/EventDetailPage'));
const EventRegistrationPage = lazy(() => import('./pages/events/EventRegistrationPage'));
const SubmissionPage        = lazy(() => import('./pages/submission/SubmissionPage'));
const ProfilePage           = lazy(() => import('./pages/profile/ProfilePage'));

// ─── Shared page-level loading spinner ───────────────────────────────────────
function PageLoader() {
  return (
    <div className="full-screen-loader">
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
            background: '#1c1c30',
            color: '#f1f1f8',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            fontSize: '0.875rem',
            fontFamily: 'Inter, system-ui, sans-serif',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#1c1c30' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#1c1c30' } },
          duration: 3500,
        }}
      />
      <BrowserRouter>
        <Routes>
          {/* Public-only routes (redirect to /dashboard when logged in) */}
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login"          element={<LoginPage />} />
            <Route path="/register"       element={<RegisterPage />} />
            <Route path="/oauth/callback" element={<OAuthCallbackPage />} />
          </Route>

          {/* Protected routes — single Suspense boundary covers all lazy pages */}
          <Route element={<ProtectedRoute />}>
            <Route element={<ErrorBoundary><MobileLayout /></ErrorBoundary>}>
              <Route
                element={
                  <Suspense fallback={<PageLoader />}>
                    <Navigate to="." replace={false} />
                  </Suspense>
                }
              />
              <Route path="/dashboard"                element={<Suspense fallback={<PageLoader />}><DashboardPage /></Suspense>} />
              <Route path="/programs"                 element={<Suspense fallback={<PageLoader />}><BrowseProgramsPage /></Suspense>} />
              <Route path="/programs/:programId"      element={<Suspense fallback={<PageLoader />}><ProgramDetailPage /></Suspense>} />
              <Route path="/events/:eventId"          element={<Suspense fallback={<PageLoader />}><EventDetailPage /></Suspense>} />
              <Route path="/events/:eventId/register" element={<Suspense fallback={<PageLoader />}><EventRegistrationPage /></Suspense>} />
              <Route path="/events/:eventId/submit"   element={<Suspense fallback={<PageLoader />}><SubmissionPage /></Suspense>} />
              <Route path="/profile"                  element={<Suspense fallback={<PageLoader />}><ProfilePage /></Suspense>} />
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
