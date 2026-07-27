import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './contexts/AuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute';
import { JudgeLayout } from './components/layout/JudgeLayout';
import { ErrorBoundary } from './components/common/ErrorBoundary';

// ─── Auth page: eagerly loaded ────────────────────────────────────────────────
import JudgeLoginPage from './pages/auth/LoginPage';

// ─── App pages: lazy loaded ───────────────────────────────────────────────────
const JudgeDashboard      = lazy(() => import('./pages/dashboard/DashboardPage'));
const SubmissionListPage  = lazy(() => import('./pages/submissions/SubmissionListPage'));
const GradeSubmissionPage = lazy(() => import('./pages/submissions/GradeSubmissionPage'));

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
          },
          success: { iconTheme: { primary: '#f59e0b', secondary: '#1c1c30' } },
          error:   { iconTheme: { primary: '#f43f5e', secondary: '#1c1c30' } },
          duration: 3500,
        }}
      />
      <BrowserRouter>
        <Routes>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<JudgeLoginPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<ErrorBoundary><JudgeLayout /></ErrorBoundary>}>
              <Route path="/dashboard"
                element={<Suspense fallback={<PageLoader />}><JudgeDashboard /></Suspense>}
              />
              <Route path="/events/:eventId/submissions"
                element={<Suspense fallback={<PageLoader />}><SubmissionListPage /></Suspense>}
              />
              <Route path="/submissions/:submissionId/grade"
                element={<Suspense fallback={<PageLoader />}><GradeSubmissionPage /></Suspense>}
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
