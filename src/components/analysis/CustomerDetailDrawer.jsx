import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import CustomerDetailContent from './CustomerDetailContent';

export default function CustomerDetailDrawer({
  open,
  analysis,
  customerId,
  onClose,
  onOpenFullPage,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-ink/30 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Pelanggan #${customerId}`}
    >
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 w-full max-w-xl bg-surface h-full border-l border-line flex flex-col overflow-y-auto shadow-dropdown">
        <div className="h-14 px-6 border-b border-line flex items-center justify-between gap-3 shrink-0 sticky top-0 bg-surface z-10">
          <h2 className="font-display font-bold text-[18px] text-ink tabular truncate">
            Customer #{customerId}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenFullPage}
              className="text-[12px] font-medium text-cobalt hover:underline px-2 py-1 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 rounded"
            >
              Buka Halaman Penuh →
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-canvas transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-6 flex-1">
          <CustomerDetailContent analysis={analysis} customerId={customerId} />
        </div>
      </aside>
    </div>,
    document.body
  );
}
