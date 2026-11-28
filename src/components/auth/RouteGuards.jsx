import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { getHomeRouteForRole } from '../../lib/auth';
import { ErrorCard, FullPageLoader } from '../feedback/LoadingState';

function VerificationErrorScreen({ message, onRetry, onBackToLogin }) {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center px-4">
      <ErrorCard
        title="Gagal memverifikasi sesi"
        message={message}
        onRetry={onRetry}
        secondaryAction={{
          label: 'Masuk ulang',
          onClick: onBackToLogin,
        }}
        className="w-full mt-0"
      />
    </div>
  );
}

export function RequireAuth() {
  const {
    isAuthenticated,
    isChecking,
    verificationError,
    retryVerification,
    clearUnverifiedSession,
  } = useAuth();
  const location = useLocation();

  if (isChecking) return <FullPageLoader />;
  if (verificationError) {
    return (
      <VerificationErrorScreen
        message={verificationError}
        onRetry={retryVerification}
        onBackToLogin={clearUnverifiedSession}
      />
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function RequireRole({ allowedRoles = [] }) {
  const {
    isAuthenticated,
    isChecking,
    verificationError,
    retryVerification,
    clearUnverifiedSession,
    role,
  } = useAuth();
  const location = useLocation();

  if (isChecking) return <FullPageLoader />;
  if (verificationError) {
    return (
      <VerificationErrorScreen
        message={verificationError}
        onRetry={retryVerification}
        onBackToLogin={clearUnverifiedSession}
      />
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (!allowedRoles.includes(role)) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute({ children }) {
  const { isAuthenticated, isChecking, role } = useAuth();

  if (isChecking) return <FullPageLoader />;
  if (isAuthenticated) {
    return <Navigate to={getHomeRouteForRole(role)} replace />;
  }

  return children;
}

export function RoleHomeRedirect() {
  const {
    isAuthenticated,
    isChecking,
    verificationError,
    retryVerification,
    clearUnverifiedSession,
    role,
  } = useAuth();

  if (isChecking) return <FullPageLoader />;
  if (verificationError) {
    return (
      <VerificationErrorScreen
        message={verificationError}
        onRetry={retryVerification}
        onBackToLogin={clearUnverifiedSession}
      />
    );
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={getHomeRouteForRole(role)} replace />;
}
