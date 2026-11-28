export default function IconButton({
  children,
  type = 'button',
  variant = 'default',
  size = 'md',
  label,
  className = '',
  ...props
}) {
  const variants = {
    default:
      'rounded-full border border-line bg-surface text-ink hover:bg-canvas hover:border-line-hover',
    featured:
      'rounded-full border border-transparent bg-white/95 text-ink hover:bg-white',
    ghost:
      'rounded-md border border-transparent text-ink-muted hover:text-ink hover:bg-canvas',
  };

  const sizes = {
    sm: 'w-[30px] h-[30px]',
    md: 'w-8 h-8',
    lg: 'w-9 h-9',
  };

  return (
    <button
      type={type}
      aria-label={label}
      title={props.title || label}
      className={`inline-flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt/35 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
        variants[variant] || variants.default
      } ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
