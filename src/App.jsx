import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AnalysisProvider } from './context/AnalysisContext';
import {
  PublicOnlyRoute,
  RequireAuth,
  RequireRole,
  RoleHomeRedirect,
} from './components/auth/RouteGuards';
import DashboardLayout from './components/layout/DashboardLayout';
import LoginPage from './pages/LoginPage';
import HomePage from './pages/HomePage';
import UploadPage from './pages/UploadPage';
import HistoryPage from './pages/HistoryPage';
import DataOverviewPage from './pages/DataOverviewPage';
import EdaPage from './pages/EdaPage';
import FuzzyModelPage from './pages/FuzzyModelPage';
import CustomerAnalysisPage from './pages/CustomerAnalysisPage';
import CustomerInsightsPage from './pages/CustomerInsightsPage';
import CustomerDetailPage from './pages/CustomerDetailPage';
import CustomerPredictionPage from './pages/CustomerPredictionPage';
import AdminUserManagementPage from './pages/AdminUserManagementPage';

export default function App() {
  return (
    <AuthProvider>
      <AnalysisProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Authentication Routes */}
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <LoginPage />
                </PublicOnlyRoute>
              }
            />

            {/* Protected Dashboard Shell Routes */}
            <Route element={<RequireAuth />}>
              <Route element={<DashboardLayout />}>
                {/* Analyst-Only Workspace & Analytics Routes */}
                <Route element={<RequireRole allowedRoles={['analyst']} />}>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/upload" element={<UploadPage />} />
                  <Route path="/history" element={<HistoryPage />} />
                  <Route path="/analysis/overview" element={<DataOverviewPage />} />
                  <Route path="/analysis/eda" element={<EdaPage />} />
                  <Route path="/analysis/model" element={<FuzzyModelPage />} />
                  <Route path="/analysis/customers" element={<CustomerAnalysisPage />} />
                  <Route path="/analysis/insights" element={<CustomerInsightsPage />} />
                  <Route path="/analysis/customer-detail" element={<CustomerDetailPage />} />
                  <Route path="/analysis/prediction" element={<CustomerPredictionPage />} />
                </Route>

                {/* Admin-Only Management Routes */}
                <Route element={<RequireRole allowedRoles={['admin']} />}>
                  <Route path="/admin/users" element={<AdminUserManagementPage />} />
                </Route>
              </Route>
            </Route>

            {/* Catch-all Fallback Redirect */}
            <Route path="*" element={<RoleHomeRedirect />} />
          </Routes>
        </BrowserRouter>
      </AnalysisProvider>
    </AuthProvider>
  );
}
