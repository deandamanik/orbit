import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { setAccessToken, setUnauthorizedHandler } from '../lib/api';
import { authApi } from '../lib/endpoints';
import {
  clearStoredSession,
  fetchCurrentUser,
  loginWithPassword,
  readStoredSession,
  registerAnalyst,
  saveStoredSession,
} from '../lib/auth';
import { AuthContext } from './useAuth';

const SESSION_EXPIRED_NOTICE = 'Sesi Anda telah berakhir. Silakan masuk kembali.';

function readInitialSession() {
  const stored = readStoredSession();
  setAccessToken(stored?.accessToken);
  return stored;
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readInitialSession);
  const [status, setStatus] = useState(() => (session ? 'checking' : 'ready'));
  const [verificationError, setVerificationError] = useState('');
  const [verifyAttempt, setVerifyAttempt] = useState(0);
  const [notice, setNotice] = useState('');

  const hasSessionRef = useRef(Boolean(session));
  const tokenRef = useRef(session?.accessToken || null);
  const authSeqRef = useRef(0);

  const endSession = useCallback((message = '') => {
    authSeqRef.current += 1;
    hasSessionRef.current = false;
    tokenRef.current = null;
    setAccessToken(null);
    clearStoredSession();
    setSession(null);
    setVerificationError('');
    setStatus('ready');
    setNotice(message);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (hasSessionRef.current) {
        endSession(SESSION_EXPIRED_NOTICE);
      }
    });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  useEffect(() => {
    if (status !== 'checking') return undefined;

    const controller = new AbortController();
    const requestSeq = ++authSeqRef.current;

    fetchCurrentUser(controller.signal)
      .then((user) => {
        if (controller.signal.aborted || requestSeq !== authSeqRef.current) return;
        setSession((prev) => {
          if (!prev) return prev;
          const next = { ...prev, user };
          saveStoredSession(next);
          return next;
        });
        setVerificationError('');
        setStatus('ready');
      })
      .catch((err) => {
        if (controller.signal.aborted || err.name === 'AbortError') return;
        if (requestSeq !== authSeqRef.current) return;
        if (err.status === 401) {
          endSession(SESSION_EXPIRED_NOTICE);
          return;
        }
        setVerificationError(
          err.message || 'Tidak dapat memverifikasi sesi ke server.'
        );
        setStatus('error');
      });

    return () => {
      controller.abort();
    };
  }, [status, verifyAttempt, endSession]);

  useEffect(() => {
    if (!session?.expiresAt) return undefined;
    const ms = Math.max(0, session.expiresAt - Date.now());
    const timer = window.setTimeout(
      () => endSession(SESSION_EXPIRED_NOTICE),
      Math.min(ms, 2 ** 31 - 1)
    );
    return () => window.clearTimeout(timer);
  }, [session?.expiresAt, endSession]);

  const login = useCallback(async ({ email, password }) => {
    const requestSeq = ++authSeqRef.current;
    const nextSession = await loginWithPassword({ email, password });

    if (requestSeq !== authSeqRef.current) {
      return nextSession.user;
    }

    setAccessToken(nextSession.accessToken);
    tokenRef.current = nextSession.accessToken;
    hasSessionRef.current = true;
    saveStoredSession(nextSession);
    setSession(nextSession);
    setVerificationError('');
    setStatus('ready');
    setNotice('');
    return nextSession.user;
  }, []);

  const register = useCallback((payload) => registerAnalyst(payload), []);

  const logout = useCallback(async () => {
    const tokenToRevoke = tokenRef.current;
    endSession('');
    try {
      if (tokenToRevoke) {
        await authApi.logout(tokenToRevoke);
      }
    } catch {
      // Sesi lokal sudah dibersihkan meski server tidak terjangkau saat logout.
    }
  }, [endSession]);

  const retryVerification = useCallback(() => {
    if (!hasSessionRef.current) return;
    setVerificationError('');
    setStatus('checking');
    setVerifyAttempt((n) => n + 1);
  }, []);

  const clearUnverifiedSession = useCallback(() => {
    endSession('');
  }, [endSession]);

  const clearNotice = useCallback(() => setNotice(''), []);

  const isAuthenticated = status === 'ready' && Boolean(session?.user);

  const value = useMemo(
    () => ({
      session,
      user: session?.user || null,
      role: session?.user?.role || null,
      isAuthenticated,
      isChecking: status === 'checking',
      verificationError,
      notice,
      clearNotice,
      retryVerification,
      clearUnverifiedSession,
      login,
      register,
      logout,
    }),
    [
      session,
      status,
      isAuthenticated,
      verificationError,
      notice,
      clearNotice,
      retryVerification,
      clearUnverifiedSession,
      login,
      register,
      logout,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
