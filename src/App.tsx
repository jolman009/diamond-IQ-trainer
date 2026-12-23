import { useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { initializeScenarioData } from '@/utils/initializeScenarioData';
import { AuthProvider } from '@/contexts/AuthContext';
import { ActiveTeamProvider } from '@/contexts/ActiveTeamContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { RoleRoute } from '@/components/RoleRoute';
import { RoleHome } from '@/components/RoleHome';
import { Layout } from '@/components/Layout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { ResetPasswordPage } from '@/pages/ResetPasswordPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { AdaptiveDrillPage } from '@/pages/AdaptiveDrillPage';
import { ScenarioPreviewPage } from '@/pages/ScenarioPreviewPage';
import { ScenarioSelectPage } from '@/pages/ScenarioSelectPage';
import { ProgressPage } from '@/pages/ProgressPage';
import { LeaderboardPage } from '@/pages/LeaderboardPage';
import { TeamsPage } from '@/pages/TeamsPage';
import { OnboardingPage } from '@/pages/OnboardingPage';
import { AdminPage } from '@/pages/AdminPage';
import { CoachPage } from '@/pages/CoachPage';
import { PracticePlansPage } from '@/pages/PracticePlansPage';
import { PracticePlanPage } from '@/pages/PracticePlanPage';
import { ClubPage } from '@/pages/ClubPage';
import { JoinPage } from '@/pages/JoinPage';
import { AssignmentsPage } from '@/pages/AssignmentsPage';
import { AssignmentPlayPage } from '@/pages/AssignmentPlayPage';
import { ParentPage } from '@/pages/ParentPage';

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
        <ActiveTeamProvider>
          <Routes>
            {/* Public routes - no sidebar */}
            <Route path="/welcome" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            {/* Where password reset emails lead */}
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            {/* Animation review tool: shows every answer, so admins only */}
            <Route
              path="/preview"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={['admin']}>
                    <ScenarioPreviewPage />
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            {/* Invite links: works signed out too (remembers the invite until sign-in) */}
            <Route path="/join/:token" element={<JoinPage />} />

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
              path="/coach/plans"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={['coach']}>
                    <Layout>
                      <PracticePlansPage />
                    </Layout>
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/coach/plans/:id"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={['coach']}>
                    <Layout>
                      <PracticePlanPage />
                    </Layout>
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/club"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={['coach']}>
                    <Layout>
                      <ClubPage />
                    </Layout>
                  </RoleRoute>
                </ProtectedRoute>
              }
            />
            <Route
              path="/parent"
              element={
                <ProtectedRoute>
                  <RoleRoute allow={['parent']}>
                    <Layout>
                      <ParentPage />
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
              path="/assignments"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AssignmentsPage />
                  </Layout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/assignments/:id"
              element={
                <ProtectedRoute>
                  <Layout>
                    <AssignmentPlayPage />
                  </Layout>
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
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ActiveTeamProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
