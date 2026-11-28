import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  Home,
  UploadCloud,
  History,
  Database,
  BarChart3,
  SlidersHorizontal,
  ScatterChart,
  Compass,
  Cpu,
  Users,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import logoOrbit from '../../assets/logo-orbit.svg';
import { getHomeRouteForRole } from '../../lib/auth';
import { formatAnalysisTitle, formatNumber } from '../../data/mockAnalyses';

const WORKSPACE_ITEMS = [
  { label: 'Beranda', path: '/', icon: Home, end: true },
  { label: 'Upload Dataset', path: '/upload', icon: UploadCloud },
  { label: 'Riwayat Analisis', path: '/history', icon: History },
];

const ACTIVE_ANALYSIS_ITEMS = [
  { label: 'Data Overview', path: '/analysis/overview', icon: Database },
  { label: 'EDA', path: '/analysis/eda', icon: BarChart3 },
  { label: 'Fuzzy Model', path: '/analysis/model', icon: SlidersHorizontal },
];

const INTELLIGENCE_ITEMS = [
  { label: 'Customer Segmentation', path: '/analysis/customers', icon: ScatterChart },
  { label: 'Customer Insights', path: '/analysis/insights', icon: Compass },
  { label: 'Customer Prediction', path: '/analysis/prediction', icon: Cpu },
];

const ADMIN_ITEMS = [
  { label: 'User Management', path: '/admin/users', icon: Users },
];

function SidebarInner({
  collapsed = false,
  isMobile = false,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
  onLogout,
  activeDataset,
  user,
}) {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navAreaRef = useRef(null);
  const [indicator, setIndicator] = useState({
    top: 0,
    height: 24,
    visible: false,
  });

  const isCollapsed = collapsed && !isMobile;
  const [collapsedBgHovered, setCollapsedBgHovered] = useState(false);
  const showExpandHint = isCollapsed && collapsedBgHovered;
  const isAdmin = user?.role === 'admin';
  const homeRoute = getHomeRouteForRole(user?.role);

  const isNavOrActionTarget = (target) =>
    Boolean(target?.closest?.('a, button:not([data-expand-trigger="true"])'));

  const handleCollapsedPointer = (event) => {
    if (!isCollapsed) return;
    const overItem = isNavOrActionTarget(event.target);
    setCollapsedBgHovered(!overItem);
  };

  const handleCollapsedBackgroundClick = (event) => {
    if (!isCollapsed) return;
    if (event.target?.closest?.('a, button')) return;
    setCollapsedBgHovered(false);
    onToggleCollapse?.();
  };

  const datasetParam = searchParams.get('dataset');
  const querySuffix = datasetParam ? `?dataset=${encodeURIComponent(datasetParam)}` : '';
  const activeDatasetTitle = formatAnalysisTitle(activeDataset);

  useLayoutEffect(() => {
    const updateIndicator = () => {
      const navArea = navAreaRef.current;
      const activeLink = navArea?.querySelector('a[aria-current="page"]');
      if (!navArea || !activeLink) {
        setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const areaRect = navArea.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      const insetY = 6;

      setIndicator({
        top: Math.round(linkRect.top - areaRect.top + insetY),
        height: Math.max(16, Math.round(linkRect.height - insetY * 2)),
        visible: true,
      });
    };

    updateIndicator();
    const rafId = window.requestAnimationFrame(updateIndicator);
    window.addEventListener('resize', updateIndicator);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateIndicator);
    };
  }, [location.pathname, isCollapsed, isAdmin, activeDatasetTitle]);

  const renderLink = (item, withQuery = false) => {
    const Icon = item.icon;
    const to = withQuery ? `${item.path}${querySuffix}` : item.path;

    return (
      <NavLink
        key={item.path}
        to={to}
        end={item.end}
        onClick={onNavigate}
        title={isCollapsed ? item.label : undefined}
        aria-label={isCollapsed ? item.label : undefined}
        className={({ isActive }) => {
          const layoutCls = isCollapsed
            ? 'justify-center px-0'
            : 'px-2.5 gap-2.5';
          const activeCls = isActive
            ? 'bg-cobalt-soft text-ink font-semibold'
            : 'text-ink-muted font-normal hover:bg-canvas hover:text-ink';
          return `relative flex items-center w-full py-2 rounded-[10px] text-[14px] transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 ${layoutCls} ${activeCls}`;
        }}
      >
        {({ isActive }) => (
          <>
            <Icon
              className={`w-4 h-4 shrink-0 ${
                isActive ? 'text-cobalt' : 'text-current'
              }`}
              aria-hidden="true"
            />
            {isCollapsed ? (
              <span className="sr-only">{item.label}</span>
            ) : (
              <span className="truncate">{item.label}</span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  return (
    <div
      onMouseMove={handleCollapsedPointer}
      onMouseLeave={() => setCollapsedBgHovered(false)}
      onClick={handleCollapsedBackgroundClick}
      className={`flex flex-col justify-between h-full select-none ${
        showExpandHint ? 'cursor-e-resize' : ''
      }`}
    >
      {/* Top Brand Header + Navigation */}
      <div className="flex flex-col min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div
          className={`h-14 border-b border-line shrink-0 flex items-center ${
            isCollapsed ? 'justify-center px-2' : 'justify-between px-4 gap-2'
          }`}
        >
          {isCollapsed ? (
            <button
              type="button"
              data-expand-trigger="true"
              onClick={() => {
                setCollapsedBgHovered(false);
                onToggleCollapse?.();
              }}
              aria-label="Perluas sidebar"
              aria-expanded={false}
              aria-controls="orbit-sidebar"
              title="Perluas sidebar"
              className={`group relative inline-flex items-center justify-center w-9 h-9 rounded-lg transition-colors cursor-e-resize focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 ${
                showExpandHint ? 'bg-canvas' : 'hover:bg-canvas'
              }`}
            >
              <img
                src={logoOrbit}
                alt=""
                aria-hidden="true"
                className={`w-[26px] h-[25px] object-contain transition-all duration-150 group-focus-visible:opacity-0 group-focus-visible:scale-90 ${
                  showExpandHint ? 'opacity-0 scale-90' : 'opacity-100 scale-100'
                }`}
              />
              <PanelLeftOpen
                className={`w-4 h-4 text-ink absolute transition-all duration-150 group-focus-visible:opacity-100 group-focus-visible:scale-100 ${
                  showExpandHint ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                }`}
                aria-hidden="true"
              />
            </button>
          ) : (
            <>
              <Link
                to={homeRoute}
                onClick={onNavigate}
                aria-label={isAdmin ? 'ORBIT: User Management' : 'ORBIT: Beranda'}
                className="flex items-center gap-2.5 min-w-0 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
              >
                <img
                  src={logoOrbit}
                  alt=""
                  aria-hidden="true"
                  className="w-[26px] h-[25px] object-contain shrink-0"
                />
                <div className="leading-none min-w-0">
                  <div className="font-display font-extrabold text-[15px] tracking-[0.1em] text-ink">
                    ORBIT
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5 truncate">
                    Customer Intelligence
                  </div>
                </div>
              </Link>

              {!isMobile ? (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label="Ciutkan sidebar"
                  aria-expanded
                  aria-controls="orbit-sidebar"
                  title="Ciutkan sidebar"
                  className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
                >
                  <PanelLeftClose className="w-4 h-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Tutup navigasi"
                  className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Role-Separated Navigation Groups with Sliding Active Left Indicator */}
        <div ref={navAreaRef} className="relative p-3 space-y-5">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute left-0 top-0 w-[3.5px] rounded-r bg-cobalt transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              indicator.visible ? 'opacity-100' : 'opacity-0'
            }`}
            style={{
              transform: `translateY(${indicator.top}px)`,
              height: `${indicator.height}px`,
            }}
          />

          {isAdmin ? (
            <div>
              {!isCollapsed && (
                <div className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">
                  Admin
                </div>
              )}
              <nav aria-label="Admin" className="space-y-0.5">
                {ADMIN_ITEMS.map((item) => renderLink(item))}
              </nav>
            </div>
          ) : (
            <>
              {/* Workspace */}
              <div>
                {!isCollapsed && (
                  <div className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">
                    Workspace
                  </div>
                )}
                <nav aria-label="Workspace" className="space-y-0.5">
                  {WORKSPACE_ITEMS.map((item) => renderLink(item))}
                </nav>
              </div>

              {/* Active Analysis */}
              <div>
                {!isCollapsed && (
                  <>
                    <div className="px-2.5 mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-ink-muted">
                        Active Analysis
                      </span>
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          !activeDataset
                            ? 'bg-slate-300'
                            : activeDataset.modelStatus === 'completed'
                            ? 'bg-teal-600'
                            : activeDataset.modelStatus === 'failed'
                            ? 'bg-red-500'
                            : 'bg-tangerine'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="mx-1 mb-2.5 px-3 py-2.5 rounded-xl bg-surface shadow-[0_1px_4px_rgba(17,19,24,0.04)] border border-[#ECEEF3]">
                      {activeDataset ? (
                        <>
                          <div
                            className="text-[12px] font-medium text-ink truncate"
                            title={activeDatasetTitle}
                          >
                            {activeDatasetTitle}
                          </div>
                          <div className="text-[11px] text-ink-muted tabular mt-0.5 truncate">
                            {formatNumber(activeDataset.customerCount)} pelanggan
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="text-[12px] font-medium text-ink-muted truncate">
                            Belum ada analisis aktif
                          </div>
                          <div className="text-[11px] text-ink-muted mt-0.5 truncate">
                            Unggah atau buka riwayat
                          </div>
                        </>
                      )}
                    </div>
                  </>
                )}
                <nav aria-label="Active Analysis" className="space-y-0.5">
                  {ACTIVE_ANALYSIS_ITEMS.map((item) => renderLink(item, true))}
                </nav>
              </div>

              {/* Intelligence */}
              <div>
                {!isCollapsed && (
                  <div className="px-2.5 mb-1.5 text-[11px] font-medium text-ink-muted">
                    Intelligence
                  </div>
                )}
                <nav aria-label="Intelligence" className="space-y-0.5">
                  {INTELLIGENCE_ITEMS.map((item) => renderLink(item, true))}
                </nav>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Logout Footer */}
      <div className="border-t border-line p-3 shrink-0">
        <button
          type="button"
          onClick={onLogout}
          title={isCollapsed ? 'Keluar' : undefined}
          aria-label="Keluar"
          className={`flex items-center w-full py-2 rounded-[10px] text-[13.5px] font-medium text-ink-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 ${
            isCollapsed ? 'justify-center px-0' : 'px-2.5 gap-2.5'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {isCollapsed ? (
            <span className="sr-only">Keluar</span>
          ) : (
            <span>Keluar</span>
          )}
        </button>
      </div>
    </div>
  );
}

export default function Sidebar({
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  onLogout,
  activeDataset,
  user,
}) {
  return (
    <>
      {/* Desktop Inset White Sidebar */}
      <aside
        id="orbit-sidebar"
        aria-label="Navigasi utama ORBIT"
        className={`hidden lg:flex lg:flex-col shrink-0 bg-surface border border-line rounded-[18px] h-[calc(100vh-24px)] sticky top-3 z-20 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[70px]' : 'w-[240px]'
        }`}
      >
        <SidebarInner
          collapsed={collapsed}
          onToggleCollapse={onToggleCollapse}
          onLogout={onLogout}
          activeDataset={activeDataset}
          user={user}
        />
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi ORBIT"
        >
          <div
            className="fixed inset-0 bg-ink/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[240px] max-w-[85vw] h-full bg-surface border-r border-y border-line rounded-r-[18px] shadow-dropdown">
            <SidebarInner
              isMobile
              onCloseMobile={onCloseMobile}
              onNavigate={onCloseMobile}
              onLogout={onLogout}
              activeDataset={activeDataset}
              user={user}
            />
          </aside>
        </div>
      )}
    </>
  );
}
