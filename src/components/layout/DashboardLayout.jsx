import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Info, X } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { useAnalysis } from '../../context/useAnalysis';
import { ErrorCard, LoadingCard } from '../feedback/LoadingState';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const SIDEBAR_STORAGE_KEY = 'orbit-sidebar-collapsed';

function readInitialCollapsed() {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export default function DashboardLayout() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const {
    analyses,
    activeAnalysis,
    toastMessage,
    dismissToast,
    listStatus,
    listError,
    listLoadedOnce,
    refreshAnalyses,
    detailStatus,
    detailError,
    retryActiveDetail,
  } = useAnalysis();

  const [collapsed, setCollapsed] = useState(readInitialCollapsed);
  const [mobileOpen, setMobileOpen] = useState(false);

  const shellUser = user || {
    fullName: 'Tim Analis',
    initials: 'TA',
    role: 'analyst',
  };

  const datasetQuery = searchParams.get('dataset');
  const resolvedAnalysis =
    (datasetQuery &&
      analyses.find(
        (item) => item.id === datasetQuery || item.filename === datasetQuery
      )) ||
    activeAnalysis;

  const activeDataset = resolvedAnalysis
    ? {
        id: resolvedAnalysis.id,
        name: resolvedAnalysis.name,
        filename: resolvedAnalysis.filename,
        customerCount: resolvedAnalysis.customerCount,
        modelStatus: resolvedAnalysis.modelStatus,
        clusters: resolvedAnalysis.config?.c ?? 4,
      }
    : null;

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  const isAnalyst = shellUser.role === 'analyst';
  const needsDetail =
    isAnalyst &&
    Boolean(activeAnalysis) &&
    location.pathname.startsWith('/analysis/') &&
    location.pathname !== '/analysis/prediction';

  let content = <Outlet />;
  if (isAnalyst && !listLoadedOnce) {
    content =
      listStatus === 'error' ? (
        <ErrorCard
          title="Gagal memuat workspace"
          message={listError}
          onRetry={() => refreshAnalyses().catch(() => {})}
        />
      ) : (
        <LoadingCard
          title="Memuat workspace..."
          description="Mengambil daftar analisis dari server ORBIT."
        />
      );
  } else if (needsDetail && detailStatus === 'loading') {
    content = (
      <LoadingCard
        title="Memuat hasil analisis..."
        description={`Mengambil data ${activeAnalysis.filename} dari server. Dataset besar membutuhkan beberapa detik.`}
      />
    );
  } else if (needsDetail && detailStatus === 'error') {
    content = (
      <ErrorCard
        title="Gagal memuat analisis"
        message={detailError}
        onRetry={retryActiveDetail}
      />
    );
  }

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage restrictions.
      }
      return next;
    });
  };

  useEffect(() => {
    if (!mobileOpen) return undefined;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className="flex min-h-screen lg:h-screen w-full lg:p-3 lg:gap-3 bg-canvas text-ink overflow-x-clip lg:overflow-hidden">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        activeDataset={activeDataset}
        user={shellUser}
        onLogout={handleLogout}
      />

      <div className="flex-1 flex flex-col min-w-0 min-h-0 bg-surface lg:rounded-[18px] lg:border lg:border-line overflow-x-clip lg:overflow-hidden">
        <Topbar onOpenMobile={() => setMobileOpen(true)} user={shellUser} />

        <div className="flex-1 lg:overflow-y-auto">
          <main className="px-4 sm:px-6 lg:px-7 py-6 max-w-[1380px] w-full mx-auto">
            {content}
          </main>
        </div>
      </div>

      {toastMessage &&
        createPortal(
          <div
            role="status"
            className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-ink text-white text-[13px] font-medium pl-3.5 pr-2.5 py-2.5 rounded-xl shadow-dropdown max-w-md page-animate"
          >
            <Info className="w-4 h-4 text-tangerine shrink-0" aria-hidden="true" />
            <span className="leading-snug">{toastMessage}</span>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Tutup notifikasi"
              className="p-1 rounded-md text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>,
          document.body
        )}
    </div>
  );
}
