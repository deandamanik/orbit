import { FolderOpen } from 'lucide-react';
import Button from './Button';

export default function EmptyState({
  icon: Icon = FolderOpen,
  title,
  description,
  primaryAction,
  secondaryAction,
  className = '',
}) {
  return (
    <div className={`max-w-xl mx-auto mt-6 ${className}`}>
      <div className="bg-surface border border-line rounded-2xl p-8 text-center">
        <div className="w-11 h-11 rounded-xl bg-cobalt-soft text-cobalt flex items-center justify-center mx-auto">
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
        <h2 className="font-display text-[20px] font-bold text-ink mt-4">
          {title}
        </h2>
        {description && (
          <p className="text-[14px] text-ink-muted mt-2 leading-relaxed max-w-md mx-auto">
            {description}
          </p>
        )}
        {(primaryAction || secondaryAction) && (
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            {primaryAction && (
              <Button
                variant="primary"
                size="md"
                onClick={primaryAction.onClick}
                icon={primaryAction.icon}
              >
                {primaryAction.label}
              </Button>
            )}
            {secondaryAction && (
              <Button
                variant="outline"
                size="md"
                onClick={secondaryAction.onClick}
                icon={secondaryAction.icon}
              >
                {secondaryAction.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
