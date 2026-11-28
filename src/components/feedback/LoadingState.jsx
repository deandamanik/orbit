import { AlertCircle, RotateCcw } from 'lucide-react';
import Button from '../ui/Button';

function Spinner({ className = 'w-5 h-5' }) {
  return (
    <svg className={`animate-spin text-cobalt ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
    </svg>
  );
}

export function LoadingCard({ title = 'Memuat data...', description, className = '' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`bg-surface border border-line rounded-2xl p-8 text-center max-w-xl mx-auto mt-6 page-animate ${className}`}
    >
      <Spinner className="w-6 h-6 mx-auto" />
      <div className="text-[15px] font-semibold text-ink mt-3">{title}</div>
      {description && <p className="text-[13px] text-ink-muted mt-1 leading-relaxed">{description}</p>}
    </div>
  );
}

export function ErrorCard({ title = 'Gagal memuat data', message, onRetry, secondaryAction, className = '' }) {
  return (
    <div
      role="alert"
      className={`bg-surface border border-red-200 rounded-2xl p-6 max-w-xl mx-auto mt-6 page-animate ${className}`}
    >
      <div className="flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div className="min-w-0">
          <h3 className="font-display text-[16px] font-bold text-red-800">{title}</h3>
          {message && <p className="text-[13px] text-red-700 mt-1 leading-relaxed break-words">{message}</p>}
          {(onRetry || secondaryAction) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {onRetry && (
                <Button variant="outline" size="sm" icon={RotateCcw} onClick={onRetry}>
                  Coba lagi
                </Button>
              )}
              {secondaryAction && (
                <Button variant="ghost" size="sm" onClick={secondaryAction.onClick}>
                  {secondaryAction.label}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FullPageLoader({ label = 'Memeriksa sesi...' }) {
  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-3" role="status">
      <Spinner className="w-7 h-7" />
      <span className="text-[13px] text-ink-muted">{label}</span>
    </div>
  );
}

export { Spinner };
