export default function PageHeader({
  title,
  description,
  eyebrow,
  backAction,
  actions,
  className = '',
}) {
  return (
    <div className={`flex flex-wrap items-end justify-between gap-4 ${className}`}>
      <div className="min-w-0">
        {backAction && <div className="mb-1.5">{backAction}</div>}
        {eyebrow && (
          <p className="text-[12px] font-medium text-cobalt mb-1">
            {eyebrow}
          </p>
        )}
        <h1 className="font-display text-[26px] sm:text-[30px] font-bold tracking-[-0.025em] text-ink leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-[14px] text-ink-muted mt-1 leading-relaxed">
            {description}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
