import { useCallback, useMemo, useState } from 'react';
import {
  authenticateMockUser,
  clearStoredSession,
  readStoredSession,
  registerMockAnalyst,
} from '../lib/auth';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);

  const login = useCallback(async ({ email, password }) => {
    const nextSession = await authenticateMockUser({ email, password });
    setSession(nextSession);
    return nextSession.user;
  }, []);

  const register = useCallback(async ({ fullName, email, password }) => {
    return registerMockAnalyst({ fullName, email, password });
  }, []);

  const logout = useCallback(() => {
    clearStoredSession();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role: session?.user?.role || null,
      isAuthenticated: Boolean(session?.user),
      login,
      register,
      logout,
    }),
    [session, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
