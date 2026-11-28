export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  pill = false,
  className = '',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  disabled = false,
  ...props
}) {
  const baseStyles =
    'inline-flex items-center justify-center font-medium transition-colors duration-150 cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed';

  const variants = {
    primary: 'bg-cobalt hover:bg-cobalt-hover active:bg-cobalt-deep text-white border border-transparent',
    secondary: 'bg-cobalt-soft hover:bg-cobalt-border/70 text-cobalt border border-transparent',
    outline: 'border border-line bg-surface hover:bg-canvas hover:border-line-hover text-ink',
    ghost: 'border border-transparent text-ink-muted hover:bg-canvas hover:text-ink',
    danger: 'bg-red-600 hover:bg-red-700 active:bg-red-800 text-white border border-transparent',
  };

  const radius = pill ? 'rounded-full' : 'rounded-lg';

  const sizes = {
    sm: `text-[13px] px-3.5 py-1.5 gap-1.5 h-8 ${radius}`,
    md: `text-[13.5px] px-4 py-2 gap-2 h-9 ${radius}`,
    lg: `text-[14px] px-5 py-2.5 gap-2 h-10 ${radius}`,
    icon: `p-0 h-9 w-9 justify-center ${pill ? 'rounded-full' : 'rounded-lg'}`,
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading ? 'true' : undefined}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <svg
          className="animate-spin h-4 w-4 text-current shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8v8z"
          />
        </svg>
      ) : (
        <>
          {Icon && iconPosition === 'left' && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
          {children}
          {Icon && iconPosition === 'right' && <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />}
        </>
      )}
    </button>
  );
}
