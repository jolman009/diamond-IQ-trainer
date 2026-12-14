import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { initializeScenarioData } from '@/utils/initializeScenarioData';
import { AuthProvider } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { RoleRoute } from '@/components/RoleRoute';
import { RoleHome } from '@/components/RoleHome';
import { Layout } from '@/components/Layout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { AdaptiveDrillPage } from '@/pages/AdaptiveDrillPage';
import { ScenarioPreviewPage } from '@/pages/ScenarioPreviewPage';
import { ScenarioSelectPage } from '@/pages/ScenarioSelectPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { TeamsPage } from '@/pages/TeamsPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { AdminPage } from '@/pages/AdminPage';
import { CoachPage } from '@/pages/CoachPage';

function App(): JSX.Element {
  useEffect(() => {
    // Set application title
    document.title = 'Diamond IQ';
    // Validate scenario dataset on app load
    initializeScenarioData();
  }, []);

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes - no sidebar */}
          <Route path="/welcome" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/preview" element={<ScenarioPreviewPage />} />

          {/* Onboarding - protected but skip onboarding check */}
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute skipOnboardingCheck>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />

          {/* Protected routes - with sidebar layout */}
          <Route
            path="/drill"
            element={
              <ProtectedRoute>
                <Layout>
                  <AdaptiveDrillPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/progress"
            element={
              <ProtectedRoute>
                <Layout>
                  <ProgressPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          {/* "/" sends each role to its own starting page */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <RoleHome />
              </ProtectedRoute>
            }
          />
          <Route
            path="/scenarios"
            element={
              <ProtectedRoute>
                <Layout>
                  <ScenarioSelectPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/coach"
            element={
              <ProtectedRoute>
                <RoleRoute allow={['coach']}>
                  <Layout>
                    <CoachPage />
                  </Layout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <RoleRoute allow={['admin']}>
                  <Layout>
                    <AdminPage />
                  </Layout>
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/leaderboard"
            element={
              <ProtectedRoute>
                <Layout>
                  <LeaderboardPage />
                </Layout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/teams"
            element={
              <ProtectedRoute>
                <Layout>
                  <TeamsPage />
                </Layout>
              </ProtectedRoute>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
