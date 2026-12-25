import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { AppLayout } from './components/layout/AppLayout';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { MeetingsPage } from './pages/MeetingsPage';
import { DecisionLibraryPage } from './pages/DecisionLibraryPage';
import { DecisionDetailPage } from './pages/DecisionDetailPage';
import { WhyWeDecidedPage } from './pages/WhyWeDecidedPage';
import { ActionTrackerPage } from './pages/ActionTrackerPage';
import { TimelinePage } from './pages/TimelinePage';
import { SettingsPage } from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink-secondary" role="status">
        Restoring your session…
      </div>
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardOverview />} />
        <Route path="meetings" element={<MeetingsPage />} />
        <Route path="decisions" element={<DecisionLibraryPage />} />
        <Route path="decisions/:id" element={<DecisionDetailPage />} />
        <Route path="why" element={<WhyWeDecidedPage />} />
        <Route path="actions" element={<ActionTrackerPage />} />
        <Route path="timeline" element={<TimelinePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
