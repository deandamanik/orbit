import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, X } from 'lucide-react';
import CustomerDetailContent from './CustomerDetailContent';

const EXIT_DURATION_MS = 280;

export default function CustomerDetailDrawer({
  open,
  analysis,
  customerId,
  onClose,
  onOpenFullPage,
}) {
  const [rendered, setRendered] = useState(open);
  const [visible, setVisible] = useState(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  if (open && !rendered) {
    setRendered(true);
  }

  useEffect(() => {
    if (!open) {
      const resetRaf = window.requestAnimationFrame(() => setVisible(false));
      const reduceMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const unmountTimer = window.setTimeout(
        () => setRendered(false),
        reduceMotion ? 0 : EXIT_DURATION_MS
      );
      return () => {
        window.cancelAnimationFrame(resetRaf);
        window.clearTimeout(unmountTimer);
      };
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    let nestedRaf = 0;
    const enterRaf = window.requestAnimationFrame(() => {
      nestedRaf = window.requestAnimationFrame(() => setVisible(true));
    });

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onCloseRef.current?.();
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(enterRaf);
      window.cancelAnimationFrame(nestedRaf);
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!rendered) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Detail Pelanggan #${customerId}`}
    >
      <div
        className={`fixed inset-0 bg-ink/30 backdrop-blur-[1px] transition-opacity duration-[280ms] ease-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={`relative z-10 w-full sm:max-w-[560px] bg-shell h-full border-l border-line flex flex-col shadow-dropdown transition-[translate,opacity] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
          visible ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0'
        }`}
      >
        <header className="px-5 sm:px-6 py-3.5 border-b border-line flex items-center justify-between gap-3 shrink-0 sticky top-0 bg-surface/95 backdrop-blur-[2px] z-10">
          <div className="min-w-0">
            <div className="text-[11px] font-medium uppercase tracking-[0.04em] text-ink-muted">
              Detail Pelanggan
            </div>
            <h2 className="font-display font-bold text-[18px] text-ink tabular truncate leading-tight mt-0.5">
              Customer #{customerId}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onOpenFullPage}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-cobalt bg-cobalt-soft/50 hover:bg-cobalt-soft px-2.5 py-1.5 rounded-lg transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35"
            >
              <span>Halaman Penuh</span>
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-canvas active:scale-95 transition-[color,background-color,scale] duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 motion-reduce:transform-none"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="orbit-scroll p-4 sm:p-6 flex-1 overflow-y-auto">
          <CustomerDetailContent analysis={analysis} customerId={customerId} />
        </div>
      </aside>
    </div>,
    document.body
  );
}
