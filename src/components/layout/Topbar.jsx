import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';

const ROUTE_BREADCRUMBS = {
  '/': { group: 'Workspace', title: 'Beranda' },
  '/upload': { group: 'Workspace', title: 'Upload Dataset' },
  '/history': { group: 'Workspace', title: 'Riwayat Analisis' },
  '/analysis/overview': { group: 'Active Analysis', title: 'Data Overview' },
  '/analysis/eda': { group: 'Active Analysis', title: 'EDA' },
  '/analysis/model': { group: 'Active Analysis', title: 'Fuzzy Model' },
  '/analysis/customers': { group: 'Intelligence', title: 'Customer Segmentation' },
  '/analysis/insights': { group: 'Intelligence', title: 'Customer Insights' },
  '/analysis/prediction': { group: 'Intelligence', title: 'Customer Prediction' },
  '/analysis/customer-detail': { group: 'Intelligence', title: 'Customer Detail' },
  '/admin/users': { group: 'Admin', title: 'User Management' },
};

export default function Topbar({ onOpenMobile, user }) {
  const location = useLocation();
  const meta = ROUTE_BREADCRUMBS[location.pathname] || ROUTE_BREADCRUMBS['/'];

  return (
    <header className="h-14 bg-surface border-b border-line px-4 sm:px-7 flex items-center justify-between gap-4 sticky top-0 z-20 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Buka menu"
          className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md border border-line text-ink-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
        >
          <Menu className="w-4 h-4" aria-hidden="true" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[13px] min-w-0">
          <span className="text-ink-muted hidden sm:inline shrink-0">
            {meta.group}
          </span>
          <span className="text-line hidden sm:inline shrink-0" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-ink truncate">
            {meta.title}
          </span>
        </nav>
      </div>

      {user && (
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-full bg-cobalt-soft text-cobalt text-[11px] font-semibold flex items-center justify-center shrink-0">
            {user.initials}
          </div>
          <span className="hidden sm:inline text-[12.5px] font-medium text-ink">
            {user.fullName}
          </span>
        </div>
      )}
    </header>
  );
}
