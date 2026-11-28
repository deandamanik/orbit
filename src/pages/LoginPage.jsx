import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import logoOrbit from '../assets/logo-orbit.svg';
import { Button, Input, SegmentedControl } from '../components/ui';
import { useAuth } from '../context/useAuth';
import { getHomeRouteForRole } from '../lib/auth';

export default function LoginPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register } = useAuth();

  const mode = location.pathname === '/register' ? 'register' : 'login';

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [regLoading, setRegLoading] = useState(false);

  const switchMode = (nextMode) => {
    setLoginError('');
    setRegError('');
    if (nextMode === 'login') {
      setRegSuccess('');
      navigate('/login', { replace: true, state: location.state });
    } else {
      navigate('/register', { replace: true, state: location.state });
    }
  };

  const handleLoginSubmit = async (event) => {
    event.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      const authenticatedUser = await login({
        email: loginEmail,
        password: loginPassword,
      });

      const fromPath = location.state?.from?.pathname;
      const fromSearch = location.state?.from?.search || '';
      const canUseFrom =
        fromPath &&
        fromPath !== '/login' &&
        fromPath !== '/register' &&
        ((authenticatedUser.role === 'admin' && fromPath.startsWith('/admin')) ||
          (authenticatedUser.role === 'analyst' && !fromPath.startsWith('/admin')));

      const target = canUseFrom
        ? `${fromPath}${fromSearch}`
        : getHomeRouteForRole(authenticatedUser.role);
      navigate(target, { replace: true });
    } catch (err) {
      setLoginError(err.message || 'Gagal masuk. Periksa kembali kredensial Anda.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();
    setRegError('');
    setRegSuccess('');
    setRegLoading(true);
    try {
      const created = await register({
        fullName: regName,
        email: regEmail,
        password: regPassword,
      });
      setLoginEmail(created.email);
      setLoginPassword('');
      setRegName('');
      setRegEmail('');
      setRegPassword('');
      setRegSuccess(
        `Akun Analyst untuk ${created.email} berhasil dibuat. Silakan masuk melalui tab Masuk.`
      );
    } catch (err) {
      setRegError(err.message || 'Gagal mendaftarkan akun.');
    } finally {
      setRegLoading(false);
    }
  };

  const fillQuickAccount = (roleType) => {
    setLoginError('');
    if (roleType === 'admin') {
      setLoginEmail('admin@orbit.id');
      setLoginPassword('admin123');
    } else {
      setLoginEmail('analyst@orbit.id');
      setLoginPassword('orbit123');
    }
  };

  const isLogin = mode === 'login';

  return (
    <div
      className="min-h-screen bg-canvas text-ink flex items-center justify-center px-4 py-8"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 45% at 50% 0%, rgba(49, 85, 231, 0.055), transparent 70%), radial-gradient(#E3E6EE 1px, transparent 1px)',
        backgroundSize: '100% 100%, 24px 24px',
      }}
    >
      <div className="w-full max-w-[404px] space-y-5 page-animate">
        {/* Centered Auth Card with Integrated Brand */}
        <main className="bg-surface border border-line rounded-2xl p-7 sm:p-8 shadow-[0_10px_32px_-14px_rgba(23,25,35,0.08)]">
          <div className="flex items-center gap-2.5 mb-5">
            <img
              src={logoOrbit}
              alt="Logo ORBIT"
              className="w-[26px] h-[25px] object-contain shrink-0"
            />
            <div className="leading-none">
              <div className="font-display font-extrabold text-[15px] tracking-[0.12em] text-ink">
                ORBIT
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5">
                Customer Intelligence
              </div>
            </div>
          </div>

          <div className="mb-5">
            <h1 className="font-display text-[22px] font-bold tracking-[-0.025em] text-ink leading-snug">
              {isLogin ? 'Masuk ke ORBIT' : 'Buat Akun Analyst'}
            </h1>
            <p className="text-[13.5px] text-ink-muted mt-1 leading-relaxed">
              {isLogin
                ? 'Gunakan akun Analyst atau Admin yang terdaftar.'
                : 'Daftarkan akun baru untuk mengakses workspace analisis ORBIT.'}
            </p>
          </div>

          {/* Mode Switcher */}
          <SegmentedControl
            shape="rounded"
            size="lg"
            fullWidth
            ariaLabel="Mode autentikasi"
            value={mode}
            onChange={switchMode}
            className="mb-5 p-1 bg-[#F4F5F8] border-transparent"
            options={[
              { value: 'login', label: 'Masuk' },
              { value: 'register', label: 'Daftar' },
            ]}
          />

          {isLogin ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
              {loginError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
                >
                  {loginError}
                </div>
              )}

              <Input
                id="login-email"
                label="Email"
                type="email"
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="nama@organisasi.id"
                required
              />

              <Input
                id="login-password"
                label="Kata Sandi"
                type={showLoginPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showLoginPassword}
                    className="p-1 text-ink-muted hover:text-ink rounded transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={loginLoading}
                className="w-full"
              >
                {loginLoading ? 'Memproses...' : 'Masuk'}
              </Button>

              <div className="pt-4 border-t border-line flex items-center justify-between gap-2 text-[12px] text-ink-muted">
                <span>Akun demo sementara:</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fillQuickAccount('analyst')}
                    className="text-cobalt hover:underline font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded px-0.5"
                  >
                    Analyst
                  </button>
                  <button
                    type="button"
                    onClick={() => fillQuickAccount('admin')}
                    className="text-cobalt hover:underline font-medium cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded px-0.5"
                  >
                    Admin
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
              {regError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-[13px] text-red-700"
                >
                  {regError}
                </div>
              )}

              {regSuccess && (
                <div
                  role="status"
                  className="rounded-lg bg-teal-50 border border-teal-200 px-3 py-2.5 text-[13px] text-teal-800 space-y-1.5"
                >
                  <p>{regSuccess}</p>
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="text-[12.5px] font-semibold text-teal-900 underline cursor-pointer"
                  >
                    Lanjut ke Masuk →
                  </button>
                </div>
              )}

              <Input
                id="register-name"
                label="Nama Lengkap"
                type="text"
                autoComplete="name"
                value={regName}
                onChange={(e) => setRegName(e.target.value)}
                placeholder="Contoh: Ni Made Sari"
                required
              />

              <Input
                id="register-email"
                label="Email"
                type="email"
                autoComplete="email"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                placeholder="nama@organisasi.id"
                required
              />

              <Input
                id="register-password"
                label="Kata Sandi (min. 8 karakter)"
                type={showRegPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                placeholder="Buat kata sandi"
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => setShowRegPassword((prev) => !prev)}
                    aria-label={showRegPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                    aria-pressed={showRegPassword}
                    className="p-1 text-ink-muted hover:text-ink rounded transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
                  >
                    {showRegPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                }
              />

              <p className="text-[12px] text-ink-muted bg-[#FAFAFB] border border-line rounded-lg px-3 py-2 leading-relaxed">
                Pendaftaran akun tersedia untuk Analyst.
              </p>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={regLoading}
                className="w-full"
              >
                {regLoading ? 'Mendaftarkan...' : 'Daftar sebagai Analyst'}
              </Button>
            </form>
          )}
        </main>

        <footer className="text-center text-[12px] text-ink-muted">
          Platform Analitik Segmentasi Pelanggan (RFM, Fuzzy C-Means &amp; FIS Mamdani)
        </footer>
      </div>
    </div>
  );
}
